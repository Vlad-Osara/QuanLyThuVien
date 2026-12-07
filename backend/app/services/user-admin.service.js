const ApiError = require("../api-error");
const {
  COLLECTIONS,
  ROLES,
  ACCOUNT_STATUS,
  ACTIVE_BORROW_STATUSES,
  PAYMENT_STATUS,
  AUDIT_CATEGORIES,
  BUSINESS_RULES,
} = require("../utils/constants");
const NotificationService = require("./notification.service");
const AuditLogService = require("./audit-log.service");

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Tập trung xử lý nghiệp vụ và dữ liệu về quản trị tài khoản. Được dùng bởi user-admin.controller.js.
class UserAdminService {
  // Giữ các collection và phụ thuộc phục vụ quản trị tài khoản.
  constructor(client) {
    this.db = client.db();
    this.readerCol = this.db.collection(COLLECTIONS.DOCGIA);
    this.staffCol = this.db.collection(COLLECTIONS.NHANVIEN);
    this.borrowCol = this.db.collection(COLLECTIONS.THEODOIMUONSACH);
    this.violationCol = this.db.collection(COLLECTIONS.VIPHAM);
    this.notifyService = new NotificationService(client);
    this.auditService = new AuditLogService(client);
  }

  // Chuẩn hóa bản ghi độc giả cho danh sách quản trị.
  normalizeReader(r) {
    return {
      MaTaiKhoan: r.MaDocGia,
      LoaiTaiKhoan: "DOCGIA",
      HoTen: `${r.HoLot || ""} ${r.Ten || ""}`.trim(),
      HoLot: r.HoLot,
      Ten: r.Ten,
      Email: r.Email,
      SoDienThoai: r.DienThoai || "",
      DiaChi: r.DiaChi || "",
      VaiTro: ROLES.USER,
      TrangThai: r.TrangThai,
      DiemTieuCuc: r.DiemTieuCuc || 0,
      AnhDaiDien: r.AnhDaiDien || null,
      NgayKhoa: r.NgayKhoa || null,
      Deleted: Boolean(r.Deleted),
      DeletedAt: r.DeletedAt || null,
      CreatedAt: r.CreatedAt,
    };
  }

  // Chuẩn hóa bản ghi nhân viên cho danh sách quản trị.
  normalizeStaff(s) {
    return {
      MaTaiKhoan: s.MaNV,
      LoaiTaiKhoan: "NHANVIEN",
      HoTen: s.HoTen,
      Email: s.Email,
      SoDienThoai: s.SoDienThoai || "",
      DiaChi: s.DiaChi || "",
      VaiTro: s.ChucVu,
      TrangThai: s.TrangThai,
      DiemTieuCuc: null,
      AnhDaiDien: s.AnhDaiDien || null,
      NgayKhoa: s.NgayKhoa || null,
      Deleted: Boolean(s.Deleted),
      DeletedAt: s.DeletedAt || null,
      CreatedAt: s.CreatedAt,
    };
  }

  // Lấy danh sách tài khoản theo bộ lọc và phân trang. Được gọi từ user-admin.controller.js.
  async listUsers({ q = "", role = "", status = "", deleted = false, page = 1, limit = 15 } = {}) {
    const showDeleted = deleted === true || deleted === "true";
    const [readers, staffs] = await Promise.all([
      this.readerCol
        .find({}, { projection: { MatKhau: 0 } })
        .sort({ CreatedAt: -1 })
        .toArray(),
      this.staffCol
        .find({}, { projection: { MatKhau: 0 } })
        .sort({ CreatedAt: -1 })
        .toArray(),
    ]);

    const allCombined = [
      ...readers.map((r) => this.normalizeReader(r)),
      ...staffs.map((s) => this.normalizeStaff(s)),
    ].sort((a, b) => new Date(b.CreatedAt || 0) - new Date(a.CreatedAt || 0));

    const activePool = allCombined.filter((u) => !u.Deleted);
    const deletedPool = allCombined.filter((u) => u.Deleted);

    const counts = {
      all: activePool.length,
      blacklist: activePool.filter((u) => u.TrangThai === ACCOUNT_STATUS.DANH_SACH_DEN).length,
      locked: activePool.filter((u) => u.TrangThai === ACCOUNT_STATUS.KHOA).length,
      deleted: deletedPool.length,
    };

    let filtered = showDeleted ? deletedPool : activePool;
    if (role) {
      filtered = filtered.filter((u) => u.VaiTro === role);
    }
    if (status) {
      filtered = filtered.filter((u) => u.TrangThai === status);
    }
    if (q && q.trim()) {
      const kw = q.trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          (u.MaTaiKhoan || "").toLowerCase().includes(kw) ||
          (u.HoTen || "").toLowerCase().includes(kw) ||
          (u.SoDienThoai || "").toLowerCase().includes(kw) ||
          (u.Email || "").toLowerCase().includes(kw)
      );
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 15));
    const total = filtered.length;
    const items = filtered.slice((pageNum - 1) * pageSize, pageNum * pageSize);

    return {
      items,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      counts,
    };
  }

  // Tra cứu tài khoản đích trước thao tác quản trị.
  async findTarget(targetId) {
    if (targetId.startsWith("DG-")) {
      const doc = await this.readerCol.findOne({ MaDocGia: targetId }, { projection: { MatKhau: 0 } });
      return doc ? { type: "DOCGIA", doc } : null;
    }
    const doc = await this.staffCol.findOne({ MaNV: targetId }, { projection: { MatKhau: 0 } });
    return doc ? { type: "NHANVIEN", doc } : null;
  }

  // Áp dụng thao tác khóa hoặc mở khóa và lưu lý do. Được gọi từ user-admin.controller.js.
  async lockOrUnlock({ targetId, action, reason, adminMaNV }) {
    const cleanReason = (reason || "").trim();
    if (!cleanReason) {
      throw new ApiError(400, "Vui lòng nhập lý do thực hiện thao tác.");
    }
    if (!["lock", "unlock"].includes(action)) {
      throw new ApiError(400, "Thao tác không hợp lệ (chỉ chấp nhận lock hoặc unlock).");
    }

    const found = await this.findTarget(targetId);
    if (!found || found.doc.Deleted) {
      throw new ApiError(404, "Không tìm thấy tài khoản người dùng.");
    }
    const { type, doc } = found;

    if (targetId === adminMaNV) {
      throw new ApiError(403, "Không thể tự khóa hoặc tự thao tác lên tài khoản của chính mình.");
    }
    if (type === "NHANVIEN" && doc.ChucVu === ROLES.ADMIN) {
      throw new ApiError(403, "Không được phép khóa tài khoản Quản trị viên (ADMIN).");
    }

    const now = new Date();
    const col = type === "DOCGIA" ? this.readerCol : this.staffCol;
    const idField = type === "DOCGIA" ? "MaDocGia" : "MaNV";

    if (action === "lock") {
      if (doc.TrangThai === ACCOUNT_STATUS.KHOA) {
        throw new ApiError(409, "Tài khoản này đã ở trạng thái Khóa trước đó.");
      }

      await col.updateOne(
        { [idField]: targetId },
        {
          $set: {
            TrangThai: ACCOUNT_STATUS.KHOA,
            NgayKhoa: now,
            UpdatedAt: now,
          },
          $inc: { PhienBanToken: 1 },
        }
      );

      await this.notifyService.create({
        maNguoiNhan: targetId,
        tieuDe: "Tài khoản đã bị khóa",
        noiDung: `Tài khoản của bạn đã bị khóa bởi quản trị viên. Lý do: ${cleanReason}. Vui lòng liên hệ trực tiếp thủ thư khi muốn mở lại tài khoản.`,
      });

      await this.auditService.log({
        hanhDong: type === "DOCGIA" ? "Khóa tài khoản độc giả" : "Khóa tài khoản nhân viên",
        chiTiet: `Quản trị viên ${adminMaNV} đã khóa tài khoản ${targetId}. Trạng thái: ${doc.TrangThai} -> Khoa.`,
        loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
        lyDo: cleanReason,
        maNV: type === "NHANVIEN" ? targetId : adminMaNV,
        maDocGia: type === "DOCGIA" ? targetId : null,
      });

      return { message: "Đã khóa tài khoản và thu hồi toàn bộ phiên đăng nhập." };
    }

    // action === "unlock"
    if (doc.TrangThai !== ACCOUNT_STATUS.KHOA) {
      throw new ApiError(409, "Tài khoản hiện không ở trạng thái Khóa.");
    }

    const nextStatus =
      type === "DOCGIA" && (doc.DiemTieuCuc || 0) > BUSINESS_RULES.BLACKLIST_THRESHOLD
        ? ACCOUNT_STATUS.DANH_SACH_DEN
        : ACCOUNT_STATUS.HOAT_DONG;

    await col.updateOne(
      { [idField]: targetId },
      {
        $set: {
          TrangThai: nextStatus,
          NgayKhoa: null,
          UpdatedAt: now,
        },
      }
    );

    await this.notifyService.create({
      maNguoiNhan: targetId,
      tieuDe: "Tài khoản đã được mở khóa",
      noiDung: `Tài khoản của bạn đã được quản trị viên mở khóa (trạng thái hiện tại: ${nextStatus}). Lý do: ${cleanReason}.`,
    });

    await this.auditService.log({
      hanhDong: type === "DOCGIA" ? "Mở khóa tài khoản độc giả" : "Mở khóa tài khoản nhân viên",
      chiTiet: `Quản trị viên ${adminMaNV} đã mở khóa tài khoản ${targetId}. Trạng thái: Khoa -> ${nextStatus}.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      lyDo: cleanReason,
      maNV: type === "NHANVIEN" ? targetId : adminMaNV,
      maDocGia: type === "DOCGIA" ? targetId : null,
    });

    return { message: `Đã mở khóa tài khoản (trạng thái: ${nextStatus}).` };
  }

  // Tổng hợp vi phạm của độc giả cho luồng quản trị. Được gọi từ user-admin.controller.js.
  async getReaderViolationsForAdmin(maDocGia) {
    const reader = await this.readerCol.findOne(
      { MaDocGia: maDocGia },
      { projection: { MatKhau: 0 } }
    );
    if (!reader) {
      throw new ApiError(404, "Không tìm thấy độc giả.");
    }
    const violations = await this.violationCol
      .find({ MaDocGia: maDocGia })
      .sort({ NgayViPham: -1 })
      .toArray();
    return { reader: this.normalizeReader(reader), violations };
  }

  // Đưa độc giả ra khỏi danh sách đen và cập nhật điểm tiêu cực. Được gọi từ user-admin.controller.js.
  async removeFromBlacklist({ maDocGia, diemTieuCucMoi = 0, lyDo, adminMaNV }) {
    const cleanReason = (lyDo || "").trim();
    const newPoints = Number(diemTieuCucMoi);

    if (!cleanReason) {
      throw new ApiError(400, "Vui lòng nhập lý do gỡ khỏi danh sách đen.");
    }
    if (!Number.isInteger(newPoints) || newPoints < 0 || newPoints > BUSINESS_RULES.BLACKLIST_THRESHOLD) {
      throw new ApiError(400, "Điểm tiêu cực mới phải là số nguyên từ 0 đến 3.");
    }

    const reader = await this.readerCol.findOne({ MaDocGia: maDocGia, Deleted: { $ne: true } });
    if (!reader) {
      throw new ApiError(404, "Không tìm thấy độc giả.");
    }
    if (reader.TrangThai !== ACCOUNT_STATUS.DANH_SACH_DEN) {
      throw new ApiError(409, "Trạng thái độc giả đã thay đổi, hiện không nằm trong danh sách đen.");
    }

    // Bảng 31 - nhánh 4a: kiểm tra không còn vi phạm ChuaThanhToan
    const unpaid = await this.violationCol
      .find({ MaDocGia: maDocGia, TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN })
      .toArray();
    if (unpaid.length > 0) {
      throw new ApiError(
        409,
        `Độc giả vẫn còn ${unpaid.length} vi phạm chưa thanh toán. Vui lòng hoàn tất thanh toán trước khi gỡ danh sách đen.`,
        { unpaidViolations: unpaid }
      );
    }

    const now = new Date();
    const updated = await this.readerCol.findOneAndUpdate(
      { MaDocGia: maDocGia, TrangThai: ACCOUNT_STATUS.DANH_SACH_DEN },
      {
        $set: {
          TrangThai: ACCOUNT_STATUS.HOAT_DONG,
          DiemTieuCuc: newPoints,
          UpdatedAt: now,
        },
      },
      { returnDocument: "after", projection: { MatKhau: 0 } }
    );
    if (!updated) {
      throw new ApiError(409, "Trạng thái độc giả đã thay đổi trước đó.");
    }

    await this.notifyService.create({
      maNguoiNhan: maDocGia,
      tieuDe: "Thẻ đã được gỡ khỏi danh sách đen",
      noiDung: `Quản trị viên đã gỡ thẻ của bạn khỏi Danh sách đen và đặt lại điểm tiêu cực về ${newPoints}/3. Lý do: ${cleanReason}. Bạn có thể tiếp tục đăng ký mượn sách.`,
    });

    await this.auditService.log({
      hanhDong: "Gỡ khỏi danh sách đen",
      chiTiet: `Quản trị viên ${adminMaNV} gỡ độc giả ${maDocGia} khỏi danh sách đen, điểm tiêu cực mới: ${newPoints}.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      lyDo: cleanReason,
      maNV: adminMaNV,
      maDocGia,
    });

    return this.normalizeReader(updated);
  }

  // Đánh dấu xóa mềm tài khoản đích. Được gọi từ user-admin.controller.js.
  async softDeleteUser({ targetId, adminMaNV }) {
    const found = await this.findTarget(targetId);
    if (!found || found.doc.Deleted) {
      throw new ApiError(404, "Không tìm thấy tài khoản người dùng.");
    }
    const { type, doc } = found;

    if (targetId === adminMaNV) {
      throw new ApiError(403, "Không thể tự xóa tài khoản của chính mình.");
    }
    if (type === "NHANVIEN" && doc.ChucVu === ROLES.ADMIN) {
      throw new ApiError(403, "Không thể xóa tài khoản Quản trị viên (ADMIN).");
    }
    if (doc.TrangThai !== ACCOUNT_STATUS.KHOA) {
      throw new ApiError(409, "Chỉ có thể xóa mềm tài khoản đang ở trạng thái Khóa.");
    }

    const lockBase = doc.NgayKhoa || doc.UpdatedAt;
    const lockedDays = lockBase ? Math.floor((Date.now() - new Date(lockBase).getTime()) / MS_PER_DAY) : 0;
    if (lockedDays < BUSINESS_RULES.SOFT_DELETE_LOCK_DAYS) {
      const remaining = BUSINESS_RULES.SOFT_DELETE_LOCK_DAYS - lockedDays;
      throw new ApiError(
        409,
        `Tài khoản chưa đủ ${BUSINESS_RULES.SOFT_DELETE_LOCK_DAYS} ngày bị khóa (còn thiếu ${remaining} ngày).`
      );
    }

    if (type === "DOCGIA") {
      const [activeBorrows, unpaidViolations] = await Promise.all([
        this.borrowCol.countDocuments({
          MaDocGia: targetId,
          TrangThai: { $in: ACTIVE_BORROW_STATUSES },
        }),
        this.violationCol.countDocuments({
          MaDocGia: targetId,
          TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN,
        }),
      ]);

      if (activeBorrows > 0) {
        throw new ApiError(409, `Độc giả vẫn còn ${activeBorrows} phiếu mượn đang lưu thông.`);
      }
      if (unpaidViolations > 0) {
        throw new ApiError(409, `Độc giả vẫn còn ${unpaidViolations} khoản vi phạm chưa thanh toán.`);
      }
    }

    const now = new Date();
    const col = type === "DOCGIA" ? this.readerCol : this.staffCol;
    const idField = type === "DOCGIA" ? "MaDocGia" : "MaNV";

    await col.updateOne(
      { [idField]: targetId },
      {
        $set: {
          Deleted: true,
          DeletedAt: now,
          DeletedBy: adminMaNV,
          UpdatedAt: now,
        },
      }
    );

    await this.auditService.log({
      hanhDong: "Xóa mềm tài khoản",
      chiTiet: `Quản trị viên ${adminMaNV} đã xóa mềm tài khoản ${targetId} (lưu dự phòng 180 ngày).`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maNV: type === "NHANVIEN" ? targetId : adminMaNV,
      maDocGia: type === "DOCGIA" ? targetId : null,
    });

    return { message: "Đã xóa mềm tài khoản (có thể khôi phục trong 180 ngày)." };
  }

  // Phục hồi tài khoản đã xóa mềm theo mã. Được gọi từ user-admin.controller.js.
  async restoreUser({ targetId, adminMaNV }) {
    const found = await this.findTarget(targetId);
    if (!found || !found.doc.Deleted) {
      throw new ApiError(404, "Không tìm thấy tài khoản đã xóa mềm.");
    }
    const { type, doc } = found;

    const deletedDays = doc.DeletedAt
      ? Math.floor((Date.now() - new Date(doc.DeletedAt).getTime()) / MS_PER_DAY)
      : 0;
    if (deletedDays > BUSINESS_RULES.USER_PURGE_DAYS) {
      throw new ApiError(409, "Tài khoản đã quá thời hạn lưu trữ 180 ngày.");
    }

    const col = type === "DOCGIA" ? this.readerCol : this.staffCol;
    const idField = type === "DOCGIA" ? "MaDocGia" : "MaNV";

    if (type === "DOCGIA") {
      const dupEmail = await this.readerCol.findOne({
        Email: doc.Email,
        MaDocGia: { $ne: targetId },
        Deleted: { $ne: true },
      });
      if (dupEmail) {
        throw new ApiError(409, "Email của tài khoản này đã được một độc giả khác sử dụng.");
      }
    } else {
      const dupStaff = await this.staffCol.findOne({
        MaNV: { $ne: targetId },
        Deleted: { $ne: true },
        $or: [{ Email: doc.Email }, { SoDienThoai: doc.SoDienThoai }],
      });
      if (dupStaff) {
        throw new ApiError(409, "Email hoặc số điện thoại đã được một nhân viên khác sử dụng.");
      }
    }

    // Bảng 33: khôi phục với Deleted = false và giữ TrangThai = Khoa
    await col.updateOne(
      { [idField]: targetId },
      {
        $set: {
          Deleted: false,
          DeletedAt: null,
          DeletedBy: null,
          TrangThai: ACCOUNT_STATUS.KHOA,
          NgayKhoa: new Date(),
          UpdatedAt: new Date(),
        },
      }
    );

    await this.auditService.log({
      hanhDong: "Khôi phục tài khoản",
      chiTiet: `Quản trị viên ${adminMaNV} đã khôi phục tài khoản ${targetId} về trạng thái Khóa.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maNV: type === "NHANVIEN" ? targetId : adminMaNV,
      maDocGia: type === "DOCGIA" ? targetId : null,
    });

    return { message: "Đã khôi phục tài khoản về trạng thái Khóa." };
  }
}

module.exports = UserAdminService;

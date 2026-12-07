const ApiError = require("../api-error");
const MongoDB = require("../utils/mongodb.util");
const {
  COLLECTIONS,
  ACCOUNT_STATUS,
  BORROW_STATUS,
  ACTIVE_BORROW_STATUSES,
  VIOLATION_TYPES,
  PAYMENT_STATUS,
  AUDIT_CATEGORIES,
  BUSINESS_RULES,
} = require("../utils/constants");
const { generateCode, endOfDayAfterDays, addDays } = require("../utils/code-generator.util");
const ViolationService = require("./violation.service");
const NotificationService = require("./notification.service");
const AuditLogService = require("./audit-log.service");

// Tập trung xử lý nghiệp vụ và dữ liệu về phiếu mượn và trả sách. Được dùng bởi borrow.controller.js.
class BorrowService {
  // Giữ các collection và phụ thuộc phục vụ phiếu mượn và trả sách.
  constructor(client) {
    this.client = client;
    this.db = client.db();
    this.borrowCol = this.db.collection(COLLECTIONS.THEODOIMUONSACH);
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
        this.readerCol = this.db.collection(COLLECTIONS.DOCGIA);
    this.staffCol = this.db.collection(COLLECTIONS.NHANVIEN);
    this.violationCol = this.db.collection(COLLECTIONS.VIPHAM);
    this.violationService = new ViolationService(client);
    this.notifyService = new NotificationService(client);
    this.auditService = new AuditLogService(client);
  }

  // Bổ sung thông tin liên quan cho các phiếu trước khi hiển thị.
  async enrichBorrows(borrows) {
    if (!borrows.length) return [];
    const sachIds = [...new Set(borrows.map((b) => b.MaSach).filter(Boolean))];
    const dgIds = [...new Set(borrows.map((b) => b.MaDocGia).filter(Boolean))];

    const [books, readers] = await Promise.all([
      sachIds.length ? this.bookCol.find({ MaSach: { $in: sachIds } }).toArray() : [],
      dgIds.length
        ? this.readerCol
            .find(
              { MaDocGia: { $in: dgIds } },
              {
                projection: {
                  MaDocGia: 1,
                  HoLot: 1,
                  Ten: 1,
                  DienThoai: 1,
                  Email: 1,
                  TrangThai: 1,
                  DiemTieuCuc: 1,
                },
              }
            )
            .toArray()
        : [],
    ]);

    const bookMap = Object.fromEntries(books.map((b) => [b.MaSach, b]));
    const readerMap = Object.fromEntries(readers.map((r) => [r.MaDocGia, r]));

    return borrows.map((b) => {
      const book = bookMap[b.MaSach];
      const reader = readerMap[b.MaDocGia];
      return {
        ...b,
        TenSach: book?.TenSach || "Đầu sách không còn tồn tại",
        TacGia: book?.TacGia || "",
        DonGia: book?.DonGia || 0,
        SoQuyenHienTai: book?.SoQuyen ?? null,
        HinhAnhSach: book?.HinhAnh || null,
        TenDocGia: reader ? `${reader.HoLot || ""} ${reader.Ten || ""}`.trim() : b.MaDocGia,
        DienThoaiDocGia: reader?.DienThoai || "",
        EmailDocGia: reader?.Email || "",
        TrangThaiDocGia: reader?.TrangThai || "",
        DiemTieuCucDocGia: reader?.DiemTieuCuc ?? 0,
      };
    });
  }

  // Tạo yêu cầu mượn sách của độc giả. Được gọi từ borrow.controller.js.
  async createBorrow(maDocGia, { MaSach, GhiChu = "" }) {
    if (!MaSach) {
      throw new ApiError(400, "Vui lòng chọn đầu sách cần mượn.");
    }

    const reader = await this.readerCol.findOne({ MaDocGia: maDocGia, Deleted: { $ne: true } });
    if (!reader) {
      throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
    }
    if (reader.TrangThai === ACCOUNT_STATUS.KHOA) {
      throw new ApiError(403, "Tài khoản của bạn đang bị khóa, không thể đăng ký mượn sách.");
    }
    if (reader.TrangThai === ACCOUNT_STATUS.DANH_SACH_DEN) {
      throw new ApiError(
        403,
        "Tài khoản đang nằm trong Danh sách đen do vượt quá điểm tiêu cực. Vui lòng thanh toán vi phạm và liên hệ quản trị viên."
      );
    }

    const unpaidViolationCount = await this.violationCol.countDocuments({
      MaDocGia: maDocGia,
      TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN,
    });
    if (unpaidViolationCount > 0) {
      throw new ApiError(
        403,
        "Bạn đang có khoản vi phạm chưa thanh toán. Vui lòng thanh toán trước khi đăng ký mượn sách."
      );
    }

    const activeCount = await this.borrowCol.countDocuments({
      MaDocGia: maDocGia,
      TrangThai: { $in: ACTIVE_BORROW_STATUSES },
    });
    if (activeCount >= BUSINESS_RULES.MAX_ACTIVE_BORROWS) {
      throw new ApiError(
        400,
        `Bạn đã đạt giới hạn tối đa ${BUSINESS_RULES.MAX_ACTIVE_BORROWS} phiếu đang lưu thông (Chờ duyệt, Chờ nhận, Đang mượn).`
      );
    }

    const book = await this.bookCol.findOne({ MaSach: MaSach, Deleted: { $ne: true } });
    if (!book) {
      throw new ApiError(404, "Đầu sách không tồn tại hoặc đã bị xóa.");
    }
    if ((book.SoQuyen || 0) <= 0) {
      throw new ApiError(400, "Đầu sách này hiện đã hết bản sao trong kho.");
    }

    const now = new Date();
    const maPhieuMuon = await generateCode(this.db, "PM-", "PHIEUMUON", 6);
    const doc = {
      MaPhieuMuon: maPhieuMuon,
      NgayTra: null,
      NgayDangKy: now,
      NgayDuyet: null,
      HanNhan: null,
      NgayMuon: null,
      NgayHenTra: null,
      SoLanGiaHan: 0,
      NgayGiaHan: null,
      TrangThai: BORROW_STATUS.CHO_DUYET,
      GhiChu: (GhiChu || "").trim() || "Đăng ký mượn trực tuyến",
      CreatedAt: now,
      UpdatedAt: now,
      MaDocGia: maDocGia,
      MaNVDuyet: null,
      MaNVGiao: null,
      MaNVNhan: null,
      MaSach: MaSach,
    };

    await this.borrowCol.insertOne(doc);

    // Thông báo cho tất cả nhân viên/admin đang hoạt động
    const activeStaff = await this.staffCol
      .find({ Deleted: { $ne: true }, TrangThai: ACCOUNT_STATUS.HOAT_DONG }, { projection: { MaNV: 1 } })
      .toArray();
    await this.notifyService.notifyMany(
      activeStaff.map((s) => s.MaNV),
      {
        tieuDe: "Yêu cầu mượn sách mới",
        noiDung: `Độc giả ${reader.HoLot} ${reader.Ten} (${maDocGia}) đăng ký mượn "${book.TenSach}" (${maPhieuMuon}).`,
        maThamChieu: maPhieuMuon,
      }
    );

    await this.auditService.log({
      hanhDong: "Đăng ký mượn",
      chiTiet: `Độc giả ${maDocGia} gửi yêu cầu mượn sách "${book.TenSach}" (${maPhieuMuon}).`,
      loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
      maDocGia,
      maSach: MaSach,
      maPhieuMuon,
    });

    const [enriched] = await this.enrichBorrows([doc]);
    return enriched;
  }

  // Lấy phiếu mượn của một độc giả, lọc theo nhóm hoặc trạng thái và phân trang. Được gọi từ borrow.controller.js.
  async listByReader(maDocGia, { group = "all", trangThai = "", page = 1, limit = 15 } = {}) {
    const query = { MaDocGia: maDocGia };
    if (trangThai) {
      query.TrangThai = trangThai;
    } else if (group === "active") {
      query.TrangThai = BORROW_STATUS.DANG_MUON;
    } else if (group === "pending") {
      query.TrangThai = { $in: [BORROW_STATUS.CHO_DUYET, BORROW_STATUS.CHO_NHAN] };
    } else if (group === "history") {
      query.TrangThai = { $nin: ACTIVE_BORROW_STATUSES };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (pageNum - 1) * pageSize;

    const [items, total, countsAgg] = await Promise.all([
      this.borrowCol
        .find(query)
        .sort({ CreatedAt: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.borrowCol.countDocuments(query),
      this.borrowCol
        .aggregate([
          { $match: { MaDocGia: maDocGia } },
          { $group: { _id: "$TrangThai", count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const cMap = Object.fromEntries(countsAgg.map((c) => [c._id, c.count]));
    const counts = {
      dangMuon: cMap[BORROW_STATUS.DANG_MUON] || 0,
      choDuyet: cMap[BORROW_STATUS.CHO_DUYET] || 0,
      choNhan: cMap[BORROW_STATUS.CHO_NHAN] || 0,
      pending: (cMap[BORROW_STATUS.CHO_DUYET] || 0) + (cMap[BORROW_STATUS.CHO_NHAN] || 0),
      history: Object.entries(cMap)
        .filter(([k]) => !ACTIVE_BORROW_STATUSES.includes(k))
        .reduce((sum, [, v]) => sum + v, 0),
    };

    const enriched = await this.enrichBorrows(items);
    return {
      items: enriched,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      counts,
    };
  }

  // Hủy phiếu của đúng độc giả khi trạng thái cho phép. Được gọi từ borrow.controller.js.
  async cancelByReader(maPhieuMuon, maDocGia) {
    return await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const borrow = await this.borrowCol.findOne(
        { MaPhieuMuon: maPhieuMuon, MaDocGia: maDocGia },
        opts
      );
      if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
      }
      if (![BORROW_STATUS.CHO_DUYET, BORROW_STATUS.CHO_NHAN].includes(borrow.TrangThai)) {
        throw new ApiError(
          409,
          "Trạng thái phiếu mượn đã thay đổi, không thể hủy. Vui lòng tải lại danh sách."
        );
      }

      const now = new Date();
      const updated = await this.borrowCol.findOneAndUpdate(
        {
          MaPhieuMuon: maPhieuMuon,
          TrangThai: { $in: [BORROW_STATUS.CHO_DUYET, BORROW_STATUS.CHO_NHAN] },
        },
        {
          $set: {
            TrangThai: BORROW_STATUS.DA_HUY,
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) {
        throw new ApiError(409, "Phiếu mượn đã thay đổi trạng thái trước đó.");
      }

      if (borrow.TrangThai === BORROW_STATUS.CHO_NHAN) {
        await this.bookCol.updateOne(
          { MaSach: borrow.MaSach },
          { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
          opts
        );
      }

      await this.auditService.log(
        {
          hanhDong: "Độc giả hủy phiếu mượn",
          chiTiet: `Độc giả ${maDocGia} đã hủy phiếu ${maPhieuMuon} từ trạng thái ${borrow.TrangThai}.`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          maDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon,
        },
        session
      );

      const [enriched] = await this.enrichBorrows([updated]);
      return enriched;
    });
  }

  // Tính hạn mới nếu phiếu đủ điều kiện gia hạn. Được gọi từ borrow.controller.js.
  async extendByReader(maPhieuMuon, maDocGia) {
    const borrow = await this.borrowCol.findOne({
      MaPhieuMuon: maPhieuMuon,
      MaDocGia: maDocGia,
    });
    if (!borrow) {
      throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (borrow.TrangThai !== BORROW_STATUS.DANG_MUON) {
      throw new ApiError(400, "Chỉ có thể gia hạn phiếu đang ở trạng thái Đang mượn.");
    }
    if ((borrow.SoLanGiaHan || 0) >= BUSINESS_RULES.MAX_RENEWALS) {
      throw new ApiError(400, "Phiếu mượn này đã sử dụng hết số lần gia hạn tối đa (1 lần).");
    }

    const now = new Date();
    if (!borrow.NgayHenTra || now > new Date(borrow.NgayHenTra)) {
      throw new ApiError(400, "Phiếu mượn đã quá hạn trả nên không thể gia hạn.");
    }

    const newDueDate = addDays(borrow.NgayHenTra, BUSINESS_RULES.RENEWAL_EXTRA_DAYS);
    const updated = await this.borrowCol.findOneAndUpdate(
      {
        MaPhieuMuon: maPhieuMuon,
        TrangThai: BORROW_STATUS.DANG_MUON,
        SoLanGiaHan: { $lt: BUSINESS_RULES.MAX_RENEWALS },
      },
      {
        $set: {
          NgayHenTra: newDueDate,
          NgayGiaHan: now,
          UpdatedAt: now,
        },
        $inc: { SoLanGiaHan: 1 },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      throw new ApiError(409, "Không thể gia hạn phiếu mượn. Vui lòng thử lại.");
    }

    await this.auditService.log({
      hanhDong: "Gia hạn mượn sách",
      chiTiet: `Độc giả ${maDocGia} gia hạn phiếu ${maPhieuMuon} thêm ${BUSINESS_RULES.RENEWAL_EXTRA_DAYS} ngày (hạn mới: ${newDueDate.toISOString().slice(0, 10)}).`,
      loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
      maDocGia,
      maSach: borrow.MaSach,
      maPhieuMuon,
    });

    const [enriched] = await this.enrichBorrows([updated]);
    return enriched;
  }

  // Lấy phiếu mượn cho nhân viên theo trạng thái, từ khóa và trang. Được gọi từ borrow.controller.js.
  async listAllForStaff({ status = "", q = "", page = 1, limit = 15 } = {}) {
    const query = {};
    if (status === "history") {
      query.TrangThai = { $nin: ACTIVE_BORROW_STATUSES };
    } else if (status === "overdue") {
      query.TrangThai = BORROW_STATUS.DANG_MUON;
      query.NgayHenTra = { $lt: new Date() };
    } else if (status) {
      query.TrangThai = status;
    }

    if (q && q.trim()) {
      const keyword = q.trim();
      const regex = { $regex: keyword, $options: "i" };
      const [matchedReaders, matchedBooks] = await Promise.all([
        this.readerCol
          .find(
            {
              $or: [
                { MaDocGia: regex },
                { HoLot: regex },
                { Ten: regex },
                { DienThoai: regex },
                { Email: regex },
              ],
            },
            { projection: { MaDocGia: 1 } }
          )
          .toArray(),
        this.bookCol
          .find(
            { $or: [{ MaSach: regex }, { TenSach: regex }] },
            { projection: { MaSach: 1 } }
          )
          .toArray(),
      ]);

      query.$or = [
        { MaPhieuMuon: regex },
        { MaDocGia: { $in: matchedReaders.map((r) => r.MaDocGia) } },
        { MaSach: { $in: matchedBooks.map((b) => b.MaSach) } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (pageNum - 1) * pageSize;

    const now = new Date();
    const [items, total, countsAgg, overdueCount] = await Promise.all([
      this.borrowCol
        .find(query)
        .sort({ CreatedAt: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.borrowCol.countDocuments(query),
      this.borrowCol
        .aggregate([{ $group: { _id: "$TrangThai", count: { $sum: 1 } } }])
        .toArray(),
      this.borrowCol.countDocuments({
        TrangThai: BORROW_STATUS.DANG_MUON,
        NgayHenTra: { $lt: now },
      }),
    ]);

    const cMap = Object.fromEntries(countsAgg.map((c) => [c._id, c.count]));
    const summary = {
      choDuyet: cMap[BORROW_STATUS.CHO_DUYET] || 0,
      choNhan: cMap[BORROW_STATUS.CHO_NHAN] || 0,
      dangMuon: cMap[BORROW_STATUS.DANG_MUON] || 0,
      quaHan: overdueCount,
      hoanTat: Object.entries(cMap)
        .filter(([k]) => !ACTIVE_BORROW_STATUSES.includes(k))
        .reduce((sum, [, v]) => sum + v, 0),
    };

    const enriched = await this.enrichBorrows(items);
    return {
      items: enriched,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      summary,
    };
  }

  // Duyệt phiếu và tính các mốc nhận sách. Được gọi từ borrow.controller.js khi nhân viên xác nhận duyệt.
  async approve(maPhieuMuon, maNV) {
    return await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon }, opts);
      if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
      }
      if (borrow.TrangThai !== BORROW_STATUS.CHO_DUYET) {
        throw new ApiError(409, "Phiếu mượn không còn ở trạng thái Chờ duyệt.");
      }

      const reader = await this.readerCol.findOne(
        { MaDocGia: borrow.MaDocGia, Deleted: { $ne: true } },
        opts
      );
      if (!reader || reader.TrangThai !== ACCOUNT_STATUS.HOAT_DONG) {
        throw new ApiError(
          409,
          "Tài khoản độc giả không ở trạng thái Hoạt động (đã bị khóa hoặc vào danh sách đen)."
        );
      }

      const unpaidViolationCount = await this.violationCol.countDocuments(
        {
          MaDocGia: borrow.MaDocGia,
          TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN,
        },
        opts
      );
      if (unpaidViolationCount > 0) {
        throw new ApiError(
          409,
          "Độc giả đang có khoản vi phạm chưa thanh toán, không thể duyệt phiếu mượn."
        );
      }

      const activeCount = await this.borrowCol.countDocuments(
        {
          MaDocGia: borrow.MaDocGia,
          TrangThai: { $in: ACTIVE_BORROW_STATUSES },
        },
        opts
      );
      if (activeCount > BUSINESS_RULES.MAX_ACTIVE_BORROWS) {
        throw new ApiError(
          409,
          `Độc giả đã vượt quá hạn mức ${BUSINESS_RULES.MAX_ACTIVE_BORROWS} phiếu đang lưu thông.`
        );
      }

      const now = new Date();
      // Trừ tồn kho nguyên tử khi duyệt phiếu
      const bookUpdated = await this.bookCol.findOneAndUpdate(
        { MaSach: borrow.MaSach, Deleted: { $ne: true }, SoQuyen: { $gt: 0 } },
        { $inc: { SoQuyen: -1 }, $set: { UpdatedAt: now } },
        { ...opts, returnDocument: "after" }
      );
      if (!bookUpdated) {
        const bookState = await this.bookCol.findOne(
          { MaSach: borrow.MaSach },
          { ...opts, projection: { Deleted: 1, SoQuyen: 1 } }
        );
        if (!bookState || bookState.Deleted === true) {
          throw new ApiError(409, "Đầu sách không còn tồn tại hoặc đã bị xóa.");
        }
        throw new ApiError(409, "Đầu sách đã hết tồn kho.");
      }

      const hanNhan = endOfDayAfterDays(now, BUSINESS_RULES.PICKUP_DEADLINE_DAYS);
      const updated = await this.borrowCol.findOneAndUpdate(
        { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.CHO_DUYET },
        {
          $set: {
            TrangThai: BORROW_STATUS.CHO_NHAN,
            NgayDuyet: now,
            HanNhan: hanNhan,
            MaNVDuyet: maNV,
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) {
        throw new ApiError(409, "Không thể duyệt vì trạng thái phiếu đã thay đổi.");
      }

      await this.notifyService.create(
        {
          maNguoiNhan: borrow.MaDocGia,
          tieuDe: "Yêu cầu mượn sách đã được duyệt",
          noiDung: `Phiếu mượn ${maPhieuMuon} ("${bookUpdated.TenSach}") đã được duyệt. Vui lòng đến quầy nhận sách trước ${hanNhan.toLocaleDateString("vi-VN")}.`,
          maThamChieu: maPhieuMuon,
        },
        session
      );

      await this.auditService.log(
        {
          hanhDong: "Duyệt phiếu mượn",
          chiTiet: `Nhân viên ${maNV} duyệt phiếu ${maPhieuMuon} của độc giả ${borrow.MaDocGia}, giữ sách "${bookUpdated.TenSach}" đến ${hanNhan.toISOString()}.`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          maNV,
          maDocGia: borrow.MaDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon,
        },
        session
      );

      const [enriched] = await this.enrichBorrows([updated]);
      return enriched;
    });
  }

  // Từ chối phiếu mượn và ghi lý do đi kèm. Được gọi từ borrow.controller.js.
  async reject(maPhieuMuon, maNV, { GhiChu = "" }) {
    const reason = (GhiChu || "").trim();
    if (!reason) {
      throw new ApiError(400, "Vui lòng nhập lý do từ chối yêu cầu mượn sách.");
    }

    const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon });
    if (!borrow) {
      throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (borrow.TrangThai !== BORROW_STATUS.CHO_DUYET) {
      throw new ApiError(409, "Phiếu mượn không còn ở trạng thái Chờ duyệt.");
    }

    const now = new Date();
    const updated = await this.borrowCol.findOneAndUpdate(
      { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.CHO_DUYET },
      {
        $set: {
          TrangThai: BORROW_STATUS.TU_CHOI,
          GhiChu: reason,
          MaNVDuyet: maNV,
          UpdatedAt: now,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi.");
    }

    const book = await this.bookCol.findOne({ MaSach: borrow.MaSach });
    await this.notifyService.create({
      maNguoiNhan: borrow.MaDocGia,
      tieuDe: "Yêu cầu mượn sách bị từ chối",
      noiDung: `Yêu cầu mượn sách ${book ? `"${book.TenSach}"` : borrow.MaSach} (${maPhieuMuon}) đã bị từ chối. Lý do: ${reason}.`,
      maThamChieu: maPhieuMuon,
    });

    await this.auditService.log({
      hanhDong: "Từ chối phiếu mượn",
      chiTiet: `Nhân viên ${maNV} từ chối phiếu ${maPhieuMuon}. Lý do: ${reason}.`,
      loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
      lyDo: reason,
      maNV,
      maDocGia: borrow.MaDocGia,
      maSach: borrow.MaSach,
      maPhieuMuon,
    });

    const [enriched] = await this.enrichBorrows([updated]);
    return enriched;
  }

  // Xác nhận giao sách để bắt đầu thời hạn mượn. Được gọi từ borrow.controller.js.
  async deliver(maPhieuMuon, maNV) {
    return await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon }, opts);
      if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
      }
      if (borrow.TrangThai !== BORROW_STATUS.CHO_NHAN) {
        throw new ApiError(409, "Chỉ có thể giao sách cho phiếu ở trạng thái Chờ nhận.");
      }

      const now = new Date();
      const reader = await this.readerCol.findOne(
        { MaDocGia: borrow.MaDocGia, Deleted: { $ne: true } },
        opts
      );

      //  Tài khoản độc giả bị khóa/danh sách đen -> từ chối & hoàn kho
      if (!reader || reader.TrangThai !== ACCOUNT_STATUS.HOAT_DONG) {
        const rejected = await this.borrowCol.findOneAndUpdate(
          { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.CHO_NHAN },
          {
            $set: {
              TrangThai: BORROW_STATUS.TU_CHOI,
              GhiChu: "Từ chối giao sách do tài khoản độc giả bị khóa hoặc nằm trong danh sách đen.",
              MaNVGiao: maNV,
              UpdatedAt: now,
            },
          },
          { ...opts, returnDocument: "after" }
        );
        await this.bookCol.updateOne(
          { MaSach: borrow.MaSach },
          { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
          opts
        );
        await this.auditService.log(
          {
            hanhDong: "Từ chối giao sách",
            chiTiet: `Nhân viên ${maNV} không thể giao sách cho phiếu ${maPhieuMuon} do tài khoản độc giả ${borrow.MaDocGia} không hoạt động.`,
            loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
            maNV,
            maDocGia: borrow.MaDocGia,
            maSach: borrow.MaSach,
            maPhieuMuon,
          },
          session
        );
        const [enriched] = await this.enrichBorrows([rejected]);
        return {
          status: "REJECTED_ACCOUNT",
          message: "Tài khoản độc giả đang bị khóa hoặc trong danh sách đen. Phiếu đã chuyển sang Từ chối và hoàn tồn kho.",
          borrow: enriched,
        };
      }

      const unpaidViolationCount = await this.violationCol.countDocuments(
        {
          MaDocGia: borrow.MaDocGia,
          TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN,
        },
        opts
      );
      if (unpaidViolationCount > 0) {
        throw new ApiError(
          409,
          "Độc giả đang có khoản vi phạm chưa thanh toán, không thể giao sách."
        );
      }

      // Quá hạn nhận sách (now > HanNhan) -> NhanTre + hoàn kho + ghi nhận vi phạm
      if (borrow.HanNhan && now > new Date(borrow.HanNhan)) {
        const latePickup = await this.borrowCol.findOneAndUpdate(
          { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.CHO_NHAN },
          {
            $set: {
              TrangThai: BORROW_STATUS.NHAN_TRE,
              GhiChu: "Quá thời hạn nhận sách (3 ngày kể từ ngày duyệt).",
              MaNVGiao: maNV,
              UpdatedAt: now,
            },
          },
          { ...opts, returnDocument: "after" }
        );
        await this.bookCol.updateOne(
          { MaSach: borrow.MaSach },
          { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
          opts
        );
        await this.violationService.recordViolation(
          {
            maDocGia: borrow.MaDocGia,
            maPhieuMuon: borrow.MaPhieuMuon,
            loaiViPham: VIOLATION_TYPES.NHAN_TRE,
            ghiChu: "Độc giả đến nhận sách quá thời hạn quy định.",
            maNV,
          },
          session
        );
        await this.auditService.log(
          {
            hanhDong: "Quá hạn nhận sách",
            chiTiet: `Phiếu ${maPhieuMuon} quá hạn nhận sách, chuyển sang NhanTre, hoàn tồn kho và ghi nhận vi phạm.`,
            loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
            maNV,
            maDocGia: borrow.MaDocGia,
            maSach: borrow.MaSach,
            maPhieuMuon,
          },
          session
        );
        const [enriched] = await this.enrichBorrows([latePickup]);
        return {
          status: "OVERDUE_PICKUP",
          message: "Phiếu đã quá hạn nhận sách. Hệ thống đã chuyển trạng thái Nhận trễ, hoàn tồn kho và ghi nhận vi phạm.",
          borrow: enriched,
        };
      }

      const ngayHenTra = addDays(now, BUSINESS_RULES.BORROW_DURATION_DAYS);
      const updated = await this.borrowCol.findOneAndUpdate(
        { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.CHO_NHAN },
        {
          $set: {
            TrangThai: BORROW_STATUS.DANG_MUON,
            NgayMuon: now,
            NgayHenTra: ngayHenTra,
            MaNVGiao: maNV,
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) {
        throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi.");
      }

      const book = await this.bookCol.findOne({ MaSach: borrow.MaSach }, opts);
      await this.notifyService.create(
        {
          maNguoiNhan: borrow.MaDocGia,
          tieuDe: "Đã bàn giao sách",
          noiDung: `Bạn đã nhận sách "${book?.TenSach || borrow.MaSach}" (${maPhieuMuon}). Hạn trả sách: ${ngayHenTra.toLocaleDateString("vi-VN")}.`,
          maThamChieu: maPhieuMuon,
        },
        session
      );

      await this.auditService.log(
        {
          hanhDong: "Giao sách",
          chiTiet: `Nhân viên ${maNV} đã giao sách cho phiếu ${maPhieuMuon}, hạn trả ${ngayHenTra.toISOString().slice(0, 10)}.`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          maNV,
          maDocGia: borrow.MaDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon,
        },
        session
      );

      const [enriched] = await this.enrichBorrows([updated]);
      return {
        status: "DELIVERED",
        message: "Xác nhận giao sách thành công.",
        borrow: enriched,
      };
    });
  }

  // Xác nhận trả sách và xử lý quá hạn nếu có. Được gọi từ borrow.controller.js.
  async confirmReturn(maPhieuMuon, maNV, { GhiChu = "" } = {}) {
    return await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon }, opts);
      if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
      }
      if (borrow.TrangThai !== BORROW_STATUS.DANG_MUON) {
        throw new ApiError(409, "Phiếu mượn không còn ở trạng thái Đang mượn.");
      }

      const now = new Date();
      const updated = await this.borrowCol.findOneAndUpdate(
        { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.DANG_MUON },
        {
          $set: {
            TrangThai: BORROW_STATUS.DA_TRA,
            NgayTra: now,
            MaNVNhan: maNV,
            GhiChu: (GhiChu || "").trim() || borrow.GhiChu,
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) {
        throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi.");
      }

      await this.bookCol.updateOne(
        { MaSach: borrow.MaSach },
        { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
        opts
      );

      let lateViolation = null;
      if (borrow.NgayHenTra && now > new Date(borrow.NgayHenTra)) {
        const diffMs = now.getTime() - new Date(borrow.NgayHenTra).getTime();
        const soNgayTre = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
        lateViolation = await this.violationService.recordViolation(
          {
            maDocGia: borrow.MaDocGia,
            maPhieuMuon: borrow.MaPhieuMuon,
            loaiViPham: VIOLATION_TYPES.TRA_TRE,
            soNgayTre,
            ghiChu: `Trả sách trễ ${soNgayTre} ngày.`,
            maNV,
          },
          session
        );
      }

      const book = await this.bookCol.findOne({ MaSach: borrow.MaSach }, opts);
      await this.notifyService.create(
        {
          maNguoiNhan: borrow.MaDocGia,
          tieuDe: "Xác nhận trả sách thành công",
          noiDung: `Thư viện đã nhận lại sách "${book?.TenSach || borrow.MaSach}" (${maPhieuMuon}).${lateViolation ? ` Phát sinh vi phạm trả trễ ${lateViolation.SoNgayTre} ngày.` : ""}`,
          maThamChieu: maPhieuMuon,
        },
        session
      );

      await this.auditService.log(
        {
          hanhDong: "Xác nhận trả sách",
          chiTiet: `Nhân viên ${maNV} xác nhận trả sách cho phiếu ${maPhieuMuon}.${lateViolation ? ` Trễ ${lateViolation.SoNgayTre} ngày.` : ""}`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          maNV,
          maDocGia: borrow.MaDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon,
        },
        session
      );

      const [enriched] = await this.enrichBorrows([updated]);
      return {
        borrow: enriched,
        violation: lateViolation,
      };
    });
  }

  // Ghi nhận mất hoặc hỏng theo mức độ do nhân viên nhập. Được gọi từ borrow.controller.js.
  async reportLossOrDamage(maPhieuMuon, maNV, { mucDo, tiLeHuHao = 0, ghiChu = "" }) {
    const validModes = [
      BORROW_STATUS.MAT_SACH,
      BORROW_STATUS.HU_HONG_HOAN_TOAN,
      BORROW_STATUS.HU_HAO,
    ];
    if (!validModes.includes(mucDo)) {
      throw new ApiError(400, "Mức độ xử lý phải là MatSach, HuHongHoanToan hoặc HuHao.");
    }

    const rate = Number(tiLeHuHao);
    if (mucDo === BORROW_STATUS.HU_HAO) {
      if (Number.isNaN(rate) || rate <= 0 || rate >= BUSINESS_RULES.DAMAGE_TOTAL_LOSS_THRESHOLD) {
        throw new ApiError(
          400,
          "Với mức Hư hao nhẹ, tỷ lệ hư hao phải lớn hơn 0% và nhỏ hơn 20%."
        );
      }
    }

    return await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon }, opts);
      if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
      }
      if (borrow.TrangThai !== BORROW_STATUS.DANG_MUON) {
        throw new ApiError(409, "Phiếu mượn không còn ở trạng thái Đang mượn.");
      }

      const now = new Date();
      const noteText = (ghiChu || "").trim() || `Xử lý sự cố: ${mucDo}`;
      const updated = await this.borrowCol.findOneAndUpdate(
        { MaPhieuMuon: maPhieuMuon, TrangThai: BORROW_STATUS.DANG_MUON },
        {
          $set: {
            TrangThai: mucDo,
            NgayTra: now,
            MaNVNhan: maNV,
            GhiChu: noteText,
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) {
        throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi.");
      }

      // Chỉ hoàn tồn kho khi hư hao nhẹ (< 20%)
      if (mucDo === BORROW_STATUS.HU_HAO) {
        await this.bookCol.updateOne(
          { MaSach: borrow.MaSach },
          { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
          opts
        );
      }

      const violation = await this.violationService.recordViolation(
        {
          maDocGia: borrow.MaDocGia,
          maPhieuMuon: borrow.MaPhieuMuon,
          loaiViPham: mucDo,
          tiLeHuHao: mucDo === BORROW_STATUS.HU_HAO ? rate : 0,
          ghiChu: noteText,
          maNV,
        },
        session
      );

      await this.auditService.log(
        {
          hanhDong: "Xử lý mất/hư hao sách",
          chiTiet: `Nhân viên ${maNV} xử lý phiếu ${maPhieuMuon} với mức ${mucDo}${mucDo === BORROW_STATUS.HU_HAO ? ` (${rate}%)` : ""}.`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          lyDo: noteText,
          maNV,
          maDocGia: borrow.MaDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon,
          maViPham: violation?.MaViPham || null,
        },
        session
      );

      const [enriched] = await this.enrichBorrows([updated]);
      return {
        borrow: enriched,
        violation,
      };
    });
  }
}

module.exports = BorrowService;

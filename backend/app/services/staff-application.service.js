const bcrypt = require("bcryptjs");
const ApiError = require("../api-error");
const {
  COLLECTIONS,
  ROLES,
  ACCOUNT_STATUS,
  STAFF_APP_STATUS,
  AUDIT_CATEGORIES,
} = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");
const NotificationService = require("./notification.service");
const AuditLogService = require("./audit-log.service");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;

// Lọc thông tin nội bộ trước khi trả hồ sơ ứng tuyển.
function sanitizeApplication(doc) {
  if (!doc) return null;
  const { MatKhau, ...rest } = doc;
  return rest;
}

// Tập trung xử lý nghiệp vụ và dữ liệu về hồ sơ ứng tuyển nhân viên. Được dùng bởi staff-application.controller.js.
class StaffApplicationService {
  // Giữ các collection và phụ thuộc phục vụ hồ sơ ứng tuyển nhân viên.
  constructor(client) {
    this.db = client.db();
    this.appCol = this.db.collection(COLLECTIONS.YEUCAUNHANVIEN);
    this.staffCol = this.db.collection(COLLECTIONS.NHANVIEN);
    this.notifyService = new NotificationService(client);
    this.auditService = new AuditLogService(client);
  }

  // Tiếp nhận hồ sơ ứng tuyển từ biểu mẫu. Được gọi từ staff-application.controller.js.
  async submit(payload) {
    const hoTenNV = (payload.HoTenNV || "").trim();
    const soDienThoai = (payload.SoDienThoai || "").trim();
    const diaChi = (payload.DiaChi || "").trim();
    const email = (payload.Email || "").trim().toLowerCase();
    const matKhau = payload.MatKhau || "";

    if (!hoTenNV || !soDienThoai || !diaChi || !email || !matKhau) {
      throw new ApiError(400, "Vui lòng nhập đầy đủ họ tên, số điện thoại, địa chỉ, email và mật khẩu.");
    }
    if (!PHONE_REGEX.test(soDienThoai)) {
      throw new ApiError(400, "Số điện thoại phải bắt đầu bằng số 0 và gồm 10-11 chữ số.");
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ApiError(400, "Địa chỉ email không đúng định dạng.");
    }
    if (matKhau.length < 8) {
      throw new ApiError(400, "Mật khẩu phải có tối thiểu 8 ký tự.");
    }
    if (payload.XacNhanMatKhau !== undefined && payload.XacNhanMatKhau !== matKhau) {
      throw new ApiError(400, "Mật khẩu nhập lại không khớp.");
    }

    const [dupStaff, dupPending] = await Promise.all([
      this.staffCol.findOne({
        Deleted: { $ne: true },
        $or: [{ Email: email }, { SoDienThoai: soDienThoai }],
      }),
      this.appCol.findOne({
        TrangThai: STAFF_APP_STATUS.CHO_DUYET,
        $or: [{ Email: email }, { SoDienThoai: soDienThoai }],
      }),
    ]);

    if (dupStaff) {
      throw new ApiError(409, "Email hoặc số điện thoại này đã thuộc về một nhân viên trong hệ thống.");
    }
    if (dupPending) {
      throw new ApiError(409, "Email hoặc số điện thoại này đang có hồ sơ ứng tuyển chờ xét duyệt.");
    }

    const now = new Date();
    const maHoSo = await generateCode(this.db, "HS-", "YEUCAUNHANVIEN", 5);
    const hashed = await bcrypt.hash(matKhau, 10);

    const doc = {
      MaHoSo: maHoSo,
      HoTenNV: hoTenNV,
      SoDienThoai: soDienThoai,
      DiaChi: diaChi,
      Email: email,
      MatKhau: hashed,
      TrangThai: STAFF_APP_STATUS.CHO_DUYET,
      ThoiGianGui: now,
      ThoiGianXuLy: null,
      LyDoTuChoi: null,
      MaNguoiDuyet: null,
      MaNV: null,
    };

    await this.appCol.insertOne(doc);

    const admins = await this.staffCol
      .find(
        { ChucVu: ROLES.ADMIN, Deleted: { $ne: true }, TrangThai: ACCOUNT_STATUS.HOAT_DONG },
        { projection: { MaNV: 1 } }
      )
      .toArray();
    await this.notifyService.notifyMany(
      admins.map((a) => a.MaNV),
      {
        tieuDe: "Hồ sơ đăng ký nhân viên mới",
        noiDung: `Ứng viên ${hoTenNV} (${soDienThoai}) vừa gửi hồ sơ ${maHoSo} chờ xét duyệt.`,
        maThamChieu: maHoSo,
      }
    );

    await this.auditService.log({
      hanhDong: "Gửi hồ sơ ứng tuyển",
      chiTiet: `Ứng viên ${hoTenNV} (${email}) gửi hồ sơ đăng ký nhân viên ${maHoSo}.`,
      loaiNhatKy: AUDIT_CATEGORIES.UNG_TUYEN,
    });

    return sanitizeApplication(doc);
  }

  // Tra cứu hồ sơ ứng tuyển theo thông tin đối chiếu. Được gọi từ staff-application.controller.js.
  async lookup({ MaHoSo, LienHe }) {
    const maHoSo = (MaHoSo || "").trim().toUpperCase();
    const contact = (LienHe || "").trim();
    if (!maHoSo || !contact) {
      throw new ApiError(400, "Vui lòng nhập mã hồ sơ và số điện thoại hoặc email đã đăng ký.");
    }

    const app = await this.appCol.findOne({
      MaHoSo: maHoSo,
      $or: [{ SoDienThoai: contact }, { Email: contact.toLowerCase() }],
    });

    if (!app) {
      // Bảng 27 - nhánh 3a: thông báo chung, không lộ sai trường nào
      throw new ApiError(404, "Không tìm thấy hồ sơ phù hợp.");
    }

    return {
      MaHoSo: app.MaHoSo,
      HoTenNV: app.HoTenNV,
      TrangThai: app.TrangThai,
      ThoiGianGui: app.ThoiGianGui,
      ThoiGianXuLy: app.ThoiGianXuLy,
      LyDoTuChoi: app.TrangThai === STAFF_APP_STATUS.TU_CHOI ? app.LyDoTuChoi : null,
      HuongDan:
        app.TrangThai === STAFF_APP_STATUS.DA_DUYET
          ? `Hồ sơ đã được duyệt. Bạn có thể đăng nhập cổng nhân viên bằng email ${app.Email}.`
          : null,
    };
  }

  // Lấy danh sách nghiệp vụ theo bộ lọc được truyền vào. Được gọi từ staff-application.controller.js.
  async listAll({ trangThai = "" } = {}) {
    const query = {};
    if (trangThai) query.TrangThai = trangThai;
    const docs = await this.appCol
      .find(query, { projection: { MatKhau: 0 } })
      .sort({ ThoiGianGui: -1, _id: -1 })
      .toArray();
    return docs;
  }

  // Duyệt hồ sơ ứng tuyển và chuyển sang bước xử lý tiếp theo. Được gọi từ staff-application.controller.js.
  async approve(maHoSo, adminMaNV) {
    const app = await this.appCol.findOne({ MaHoSo: maHoSo });
    if (!app) {
      throw new ApiError(404, "Không tìm thấy hồ sơ ứng tuyển.");
    }
    if (app.TrangThai !== STAFF_APP_STATUS.CHO_DUYET) {
      throw new ApiError(409, "Hồ sơ này đã được xử lý trước đó.");
    }

    const dupStaff = await this.staffCol.findOne({
      Deleted: { $ne: true },
      $or: [{ Email: app.Email }, { SoDienThoai: app.SoDienThoai }],
    });
    if (dupStaff) {
      throw new ApiError(409, "Email hoặc số điện thoại của hồ sơ đã tồn tại trong danh sách nhân viên.");
    }

    const now = new Date();
    const maNV = await generateCode(this.db, "NV-", "NHANVIEN", 4);
    const staffDoc = {
      MaNV: maNV,
      HoTen: app.HoTenNV,
      Email: app.Email,
      MatKhau: app.MatKhau,
      ChucVu: ROLES.STAFF,
      DiaChi: app.DiaChi,
      SoDienThoai: app.SoDienThoai,
      AnhDaiDien: null,
      TrangThai: ACCOUNT_STATUS.HOAT_DONG,
      PhienBanToken: 1,
      CreatedAt: now,
      UpdatedAt: now,
      Deleted: false,
      DeletedAt: null,
      DeletedBy: null,
      NgayKhoa: null,
    };

    await this.staffCol.insertOne(staffDoc);
    const updatedApp = await this.appCol.findOneAndUpdate(
      { MaHoSo: maHoSo, TrangThai: STAFF_APP_STATUS.CHO_DUYET },
      {
        $set: {
          TrangThai: STAFF_APP_STATUS.DA_DUYET,
          ThoiGianXuLy: now,
          MaNguoiDuyet: adminMaNV,
          MaNV: maNV,
        },
        $unset: { MatKhau: "" },
      },
      { returnDocument: "after", projection: { MatKhau: 0 } }
    );

    await this.notifyService.create({
      maNguoiNhan: maNV,
      tieuDe: "Tài khoản thủ thư đã được kích hoạt",
      noiDung: `Chào mừng ${app.HoTenNV}! Hồ sơ ${maHoSo} của bạn đã được quản trị viên phê duyệt với mã nhân viên ${maNV}.`,
      maThamChieu: maHoSo,
    });

    await this.auditService.log({
      hanhDong: "Duyệt hồ sơ nhân viên",
      chiTiet: `Quản trị viên ${adminMaNV} duyệt hồ sơ ${maHoSo}, tạo tài khoản STAFF ${maNV} (${app.HoTenNV}).`,
      loaiNhatKy: AUDIT_CATEGORIES.UNG_TUYEN,
      maNV: maNV,
    });

    return updatedApp;
  }

  // Từ chối hồ sơ ứng tuyển và ghi lý do đi kèm. Được gọi từ staff-application.controller.js.
  async reject(maHoSo, adminMaNV, { LyDoTuChoi = "" }) {
    const reason = (LyDoTuChoi || "").trim();
    if (!reason) {
      throw new ApiError(400, "Vui lòng nhập lý do từ chối hồ sơ.");
    }

    const app = await this.appCol.findOne({ MaHoSo: maHoSo });
    if (!app) {
      throw new ApiError(404, "Không tìm thấy hồ sơ ứng tuyển.");
    }
    if (app.TrangThai !== STAFF_APP_STATUS.CHO_DUYET) {
      throw new ApiError(409, "Hồ sơ này đã được xử lý trước đó.");
    }

    const updated = await this.appCol.findOneAndUpdate(
      { MaHoSo: maHoSo, TrangThai: STAFF_APP_STATUS.CHO_DUYET },
      {
        $set: {
          TrangThai: STAFF_APP_STATUS.TU_CHOI,
          ThoiGianXuLy: new Date(),
          LyDoTuChoi: reason,
          MaNguoiDuyet: adminMaNV,
        },
        $unset: { MatKhau: "" },
      },
      { returnDocument: "after", projection: { MatKhau: 0 } }
    );

    await this.auditService.log({
      hanhDong: "Từ chối hồ sơ nhân viên",
      chiTiet: `Quản trị viên ${adminMaNV} từ chối hồ sơ ${maHoSo} (${app.HoTenNV}). Lý do: ${reason}.`,
      loaiNhatKy: AUDIT_CATEGORIES.UNG_TUYEN,
      lyDo: reason,
      maNV: adminMaNV,
    });

    return updated;
  }
}

module.exports = StaffApplicationService;

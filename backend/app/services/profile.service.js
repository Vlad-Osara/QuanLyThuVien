const bcrypt = require("bcryptjs");
const ApiError = require("../api-error");
const { COLLECTIONS, ROLES, AUDIT_CATEGORIES } = require("../utils/constants");
const { uploadImageBuffer, deleteImageByUrl } = require("../utils/cloudinary.util");
const { sanitizeReader, sanitizeStaff } = require("./auth.service");
const AuditLogService = require("./audit-log.service");

const PHONE_REGEX = /^0\d{9,10}$/;

// Tập trung xử lý nghiệp vụ và dữ liệu về hồ sơ tài khoản. Được dùng bởi profile.controller.js.
class ProfileService {
  // Giữ các collection và phụ thuộc phục vụ hồ sơ tài khoản.
  constructor(client) {
    this.db = client.db();
    this.readerCol = this.db.collection(COLLECTIONS.DOCGIA);
    this.staffCol = this.db.collection(COLLECTIONS.NHANVIEN);
    this.auditService = new AuditLogService(client);
  }

  // Lấy hồ sơ của tài khoản đang đăng nhập. Được gọi từ profile.controller.js.
  getProfile(authUser) {
    if (authUser.role === ROLES.USER) {
      return sanitizeReader(authUser.account);
    }
    return sanitizeStaff(authUser.account);
  }

  // Cập nhật thông tin hồ sơ và ảnh đại diện nếu có. Được gọi từ profile.controller.js.
  async updateProfile(authUser, payload, file) {
    const now = new Date();
    const removeAvatar =
      payload.removeAvatar === true ||
      payload.removeAvatar === "true" ||
      payload.AnhDaiDien === null ||
      payload.AnhDaiDien === "";
    let newAvatarUrl = null;
    if (file && file.buffer) {
      const folder = authUser.role === ROLES.USER ? "quanlythuvien/readers" : "quanlythuvien/staff";
      newAvatarUrl = await uploadImageBuffer(file.buffer, folder, file.mimetype);
    }

    const currentPassword = payload.MatKhauHienTai || "";
    const newPassword = payload.MatKhauMoi || "";
    const wantsPasswordChange = Boolean(currentPassword || newPassword);

    if (authUser.role === ROLES.USER) {
      const reader = authUser.account;
      const hoLot = payload.HoLot !== undefined ? String(payload.HoLot).trim() : reader.HoLot;
      const ten = payload.Ten !== undefined ? String(payload.Ten).trim() : reader.Ten;
      const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : reader.DiaChi;
      const dienThoai = payload.DienThoai !== undefined ? String(payload.DienThoai).trim() : reader.DienThoai;
      const ngaySinh =
        payload.NgaySinh !== undefined
          ? payload.NgaySinh
            ? new Date(payload.NgaySinh)
            : null
          : reader.NgaySinh;
      const phai =
        payload.Phai !== undefined
          ? payload.Phai === true || payload.Phai === "true"
          : reader.Phai;

      if (!hoLot || !ten) {
        throw new ApiError(400, "Họ lót và tên không được để trống.");
      }
      if (dienThoai) {
        if (!PHONE_REGEX.test(dienThoai)) {
          throw new ApiError(400, "Số điện thoại phải bắt đầu bằng 0 và gồm 10-11 chữ số.");
        }
        const duplicatePhone = await this.readerCol.findOne({
          DienThoai: dienThoai,
          MaDocGia: { $ne: reader.MaDocGia },
          Deleted: { $ne: true },
        });
        if (duplicatePhone) {
          throw new ApiError(409, "Số điện thoại này đã thuộc về độc giả khác.");
        }
      }

      const updates = {
        HoLot: hoLot,
        Ten: ten,
        DiaChi: diaChi,
        DienThoai: dienThoai,
        NgaySinh: ngaySinh && !Number.isNaN(new Date(ngaySinh).getTime()) ? new Date(ngaySinh) : null,
        Phai: phai,
        UpdatedAt: now,
      };
      if (newAvatarUrl) {
        updates.AnhDaiDien = newAvatarUrl;
      } else if (removeAvatar) {
        updates.AnhDaiDien = null;
      }

      if (wantsPasswordChange) {
        if (!reader.MatKhau && reader.GoogleId) {
          throw new ApiError(400, "Tài khoản đăng nhập qua Google không hỗ trợ đổi mật khẩu.");
        }
        if (!currentPassword || !newPassword) {
          throw new ApiError(400, "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.");
        }
        const match = await bcrypt.compare(currentPassword, reader.MatKhau);
        if (!match) {
          throw new ApiError(400, "Mật khẩu hiện tại không chính xác.");
        }
        if (newPassword.length < 8) {
          throw new ApiError(400, "Mật khẩu mới phải có tối thiểu 8 ký tự.");
        }
        updates.MatKhau = await bcrypt.hash(newPassword, 10);
      }

      const updated = await this.readerCol.findOneAndUpdate(
        { MaDocGia: reader.MaDocGia },
        { $set: updates },
        { returnDocument: "after" }
      );

      if (
        reader.AnhDaiDien &&
        (newAvatarUrl || removeAvatar) &&
        reader.AnhDaiDien !== updates.AnhDaiDien
      ) {
        await deleteImageByUrl(reader.AnhDaiDien);
      }

      await this.auditService.log({
        hanhDong: "Cập nhật hồ sơ độc giả",
        chiTiet: `Độc giả ${reader.MaDocGia} đã cập nhật thông tin cá nhân.`,
        loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
        maDocGia: reader.MaDocGia,
      });

      return sanitizeReader(updated);
    }

    // Nhân viên / Quản trị viên (ẩn ngày sinh, giới tính theo đặc tả)
    const staff = authUser.account;
    const hoTen = payload.HoTen !== undefined ? String(payload.HoTen).trim() : staff.HoTen;
    const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : staff.DiaChi;
    const soDienThoai =
      payload.SoDienThoai !== undefined ? String(payload.SoDienThoai).trim() : staff.SoDienThoai;

    if (!hoTen) {
      throw new ApiError(400, "Họ tên nhân viên không được để trống.");
    }
    if (!soDienThoai || !PHONE_REGEX.test(soDienThoai)) {
      throw new ApiError(400, "Số điện thoại phải bắt đầu bằng 0 và gồm 10-11 chữ số.");
    }
    const dupStaffPhone = await this.staffCol.findOne({
      SoDienThoai: soDienThoai,
      MaNV: { $ne: staff.MaNV },
      Deleted: { $ne: true },
    });
    if (dupStaffPhone) {
      throw new ApiError(409, "Số điện thoại này đã thuộc về nhân viên khác.");
    }

    const updates = {
      HoTen: hoTen,
      DiaChi: diaChi,
      SoDienThoai: soDienThoai,
      UpdatedAt: now,
    };
    if (newAvatarUrl) {
      updates.AnhDaiDien = newAvatarUrl;
    } else if (removeAvatar) {
      updates.AnhDaiDien = null;
    }

    if (wantsPasswordChange) {
      if (!currentPassword || !newPassword) {
        throw new ApiError(400, "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.");
      }
      const match = await bcrypt.compare(currentPassword, staff.MatKhau);
      if (!match) {
        throw new ApiError(400, "Mật khẩu hiện tại không chính xác.");
      }
      if (newPassword.length < 8) {
        throw new ApiError(400, "Mật khẩu mới phải có tối thiểu 8 ký tự.");
      }
      updates.MatKhau = await bcrypt.hash(newPassword, 10);
    }

    const updated = await this.staffCol.findOneAndUpdate(
      { MaNV: staff.MaNV },
      { $set: updates },
      { returnDocument: "after" }
    );

    if (
      staff.AnhDaiDien &&
      (newAvatarUrl || removeAvatar) &&
      staff.AnhDaiDien !== updates.AnhDaiDien
    ) {
      await deleteImageByUrl(staff.AnhDaiDien);
    }

    await this.auditService.log({
      hanhDong: "Cập nhật hồ sơ nhân viên",
      chiTiet: `Nhân viên ${staff.HoTen} (${staff.MaNV}) đã cập nhật hồ sơ cá nhân.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maNV: staff.MaNV,
    });

    return sanitizeStaff(updated);
  }
}

module.exports = ProfileService;

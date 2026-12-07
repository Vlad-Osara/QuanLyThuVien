const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const config = require("../config");
const ApiError = require("../api-error");
const {
  COLLECTIONS,
  ROLES,
  ACCOUNT_STATUS,
  AUDIT_CATEGORIES,
  BUSINESS_RULES,
} = require("../utils/constants");
const { generateCode, addDays } = require("../utils/code-generator.util");
const { verifyGoogleIdToken } = require("../utils/google-auth.util");
const { sendOtpEmail } = require("../utils/mailer.util");
const { hashToken } = require("../middlewares/auth.middleware");
const AuditLogService = require("./audit-log.service");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;

// Tạo dữ liệu độc giả an toàn để trả về sau khi xác thực.
function sanitizeReader(doc) {
  if (!doc) return null;
  const { MatKhau, ...rest } = doc;
  return {
    ...rest,
    CoMatKhau: Boolean(MatKhau),
    VaiTro: ROLES.USER,
  };
}

// Tạo dữ liệu nhân viên an toàn để trả về sau khi xác thực.
function sanitizeStaff(doc) {
  if (!doc) return null;
  const { MatKhau, ...rest } = doc;
  return {
    ...rest,
    VaiTro: doc.ChucVu,
  };
}

// Ký JWT chứa định danh, vai trò và phiên bản token.
function signAccessToken({ userId, role, tokenVersion }) {
  return jwt.sign(
    { userId, role, tokenVersion },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

// Tập trung xử lý nghiệp vụ và dữ liệu về xác thực và phiên đăng nhập. Được dùng bởi auth.controller.js, profile.service.js.
class AuthService {
  // Giữ các collection và phụ thuộc phục vụ xác thực và phiên đăng nhập.
  constructor(client) {
    this.db = client.db();
    this.readerCol = this.db.collection(COLLECTIONS.DOCGIA);
    this.staffCol = this.db.collection(COLLECTIONS.NHANVIEN);
    this.resetCol = this.db.collection(COLLECTIONS.PASSWORDRESETTOKEN);
    this.revokeCol = this.db.collection(COLLECTIONS.JWTREVOCATIONS);
    this.auditService = new AuditLogService(client);
  }

  // Tạo tài khoản độc giả bằng thông tin đăng ký. Được gọi từ auth.controller.js.
  async registerReader(payload) {
    const email = (payload.Email || "").trim().toLowerCase();
    const matKhau = payload.MatKhau || "";
    const hoLot = (payload.HoLot || "").trim() || null;
    const ten = (payload.Ten || "").trim() || null;
    const dienThoai = (payload.DienThoai || "").trim() || null;
    const diaChi = (payload.DiaChi || "").trim() || null;
    const rawNgaySinh = (payload.NgaySinh || "").toString().trim();
    const ngaySinh = rawNgaySinh ? new Date(rawNgaySinh) : null;

    let phai = null;
    if (typeof payload.Phai === "boolean") {
      phai = payload.Phai;
    } else if (payload.Phai === "true") {
      phai = true;
    } else if (payload.Phai === "false") {
      phai = false;
    }

    if (!email || !matKhau) {
      throw new ApiError(400, "Vui lòng nhập đầy đủ email và mật khẩu.");
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ApiError(400, "Địa chỉ email không đúng định dạng.");
    }
    if (matKhau.length < 8) {
      throw new ApiError(400, "Mật khẩu phải có tối thiểu 8 ký tự.");
    }
    if (payload.XacNhanMatKhau !== undefined && payload.XacNhanMatKhau !== matKhau) {
      throw new ApiError(400, "Mật khẩu xác nhận không khớp.");
    }
    if (dienThoai && !PHONE_REGEX.test(dienThoai)) {
      throw new ApiError(400, "Số điện thoại phải bắt đầu bằng số 0 và gồm 10-11 chữ số.");
    }

    const existingEmail = await this.readerCol.findOne({ Email: email, Deleted: { $ne: true } });
    if (existingEmail) {
      throw new ApiError(409, "Email này đã được đăng ký tài khoản độc giả.");
    }
    if (dienThoai) {
      const existingPhone = await this.readerCol.findOne({
        DienThoai: dienThoai,
        Deleted: { $ne: true },
      });
      if (existingPhone) {
        throw new ApiError(409, "Số điện thoại này đã được sử dụng bởi độc giả khác.");
      }
    }

    const now = new Date();
    const maDocGia = await generateCode(this.db, "DG-", "DOCGIA", 6);
    const hashed = await bcrypt.hash(matKhau, 10);

    const doc = {
      MaDocGia: maDocGia,
      HoLot: hoLot,
      Ten: ten,
      NgaySinh: ngaySinh && !Number.isNaN(ngaySinh.getTime()) ? ngaySinh : null,
      Phai: phai,
      DiaChi: diaChi,
      DienThoai: dienThoai,
      Email: email,
      MatKhau: hashed,
      DiemTieuCuc: 0,
      TrangThai: ACCOUNT_STATUS.HOAT_DONG,
      AnhDaiDien: null,
      GoogleId: null,
      CreatedAt: now,
      UpdatedAt: now,
      Deleted: false,
      DeletedAt: null,
      DeletedBy: null,
      PhienBanToken: 1,
      NgayKhoa: null,
    };

    await this.readerCol.insertOne(doc);
    await this.auditService.log({
      hanhDong: "Đăng ký tài khoản độc giả",
      chiTiet: `Độc giả ${email} (${maDocGia}) đã đăng ký tài khoản mới.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maDocGia,
    });

    return sanitizeReader(doc);
  }

  // Xác thực email và mật khẩu của độc giả để cấp phiên. Được gọi từ auth.controller.js.
  async loginReader({ Email, MatKhau }) {
    const email = (Email || "").trim().toLowerCase();
    const password = MatKhau || "";
    if (!email || !password) {
      throw new ApiError(400, "Vui lòng nhập email và mật khẩu.");
    }

    const reader = await this.readerCol.findOne({ Email: email, Deleted: { $ne: true } });
    if (!reader) {
      throw new ApiError(401, "Email hoặc mật khẩu không chính xác.");
    }
    if (reader.TrangThai === ACCOUNT_STATUS.KHOA) {
      throw new ApiError(403, "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ thư viện.");
    }
    if (!reader.MatKhau) {
      throw new ApiError(400, "Tài khoản này được tạo qua Google. Vui lòng chọn 'Đăng nhập bằng Google'.");
    }

    const valid = await bcrypt.compare(password, reader.MatKhau);
    if (!valid) {
      throw new ApiError(401, "Email hoặc mật khẩu không chính xác.");
    }

    const token = signAccessToken({
      userId: reader.MaDocGia,
      role: ROLES.USER,
      tokenVersion: reader.PhienBanToken || 1,
    });

    return {
      token,
      user: sanitizeReader(reader),
    };
  }

  // Dùng thông tin xác thực Google để đăng nhập độc giả. Được gọi từ auth.controller.js.
  async loginReaderWithGoogle({ idToken }) {
    const googleUser = await verifyGoogleIdToken(idToken);

    let reader = await this.readerCol.findOne({
      GoogleId: googleUser.googleId,
      Deleted: { $ne: true },
    });

    if (!reader) {
      const existingByEmail = await this.readerCol.findOne({
        Email: googleUser.email,
        Deleted: { $ne: true },
      });
      if (existingByEmail) {
        //  Email đã thuộc tài khoản độc giả khác
        throw new ApiError(
          409,
          "Email này đã thuộc một tài khoản độc giả đã đăng ký trước đó. Vui lòng đăng nhập bằng Email và mật khẩu."
        );
      }

      const now = new Date();
      const maDocGia = await generateCode(this.db, "DG-", "DOCGIA", 6);
      const parts = googleUser.name.trim().split(/\s+/);
      const ten = parts.length > 1 ? parts.pop() : googleUser.givenName || googleUser.name;
      const hoLot = parts.length > 0 ? parts.join(" ") : googleUser.familyName || "Độc giả";

      reader = {
        MaDocGia: maDocGia,
        HoLot: hoLot,
        Ten: ten,
        NgaySinh: null,
        Phai: true,
        DiaChi: "",
        DienThoai: "",
        Email: googleUser.email,
        MatKhau: null,
        DiemTieuCuc: 0,
        TrangThai: ACCOUNT_STATUS.HOAT_DONG,
        AnhDaiDien: googleUser.picture || null,
        GoogleId: googleUser.googleId,
        CreatedAt: now,
        UpdatedAt: now,
        Deleted: false,
        DeletedAt: null,
        DeletedBy: null,
        PhienBanToken: 1,
        NgayKhoa: null,
      };
      await this.readerCol.insertOne(reader);
      await this.auditService.log({
        hanhDong: "Đăng ký qua Google",
        chiTiet: `Độc giả ${hoLot} ${ten} (${maDocGia}) đăng nhập lần đầu bằng Google.`,
        loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
        maDocGia,
      });
    } else if (reader.TrangThai === ACCOUNT_STATUS.KHOA) {
      throw new ApiError(403, "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ thư viện.");
    }

    const token = signAccessToken({
      userId: reader.MaDocGia,
      role: ROLES.USER,
      tokenVersion: reader.PhienBanToken || 1,
    });

    return {
      token,
      user: sanitizeReader(reader),
    };
  }

  // Xác thực email và mật khẩu của nhân viên để cấp phiên. Được gọi từ auth.controller.js.
  async loginStaff({ Email, MatKhau }) {
    const email = (Email || "").trim().toLowerCase();
    const password = MatKhau || "";
    if (!email || !password) {
      throw new ApiError(400, "Vui lòng nhập email và mật khẩu.");
    }

    const staff = await this.staffCol.findOne({ Email: email, Deleted: { $ne: true } });
    if (!staff) {
      throw new ApiError(401, "Email hoặc mật khẩu không chính xác.");
    }
    if (staff.TrangThai === ACCOUNT_STATUS.KHOA) {
      throw new ApiError(403, "Tài khoản nhân viên đang bị khóa. Vui lòng liên hệ quản trị viên.");
    }

    const valid = await bcrypt.compare(password, staff.MatKhau);
    if (!valid) {
      throw new ApiError(401, "Email hoặc mật khẩu không chính xác.");
    }

    const token = signAccessToken({
      userId: staff.MaNV,
      role: staff.ChucVu,
      tokenVersion: staff.PhienBanToken || 1,
    });

    return {
      token,
      user: sanitizeStaff(staff),
    };
  }

  // Kết thúc phiên đăng nhập hiện tại. Được gọi từ auth.controller.js.
  async logout(token) {
    if (!token) return { message: "Đăng xuất thành công." };
    let expDate = addDays(new Date(), 7);
    try {
      const decoded = jwt.decode(token);
      if (decoded && decoded.exp) {
        expDate = new Date(decoded.exp * 1000);
      }
    } catch {
      // ignore invalid token during logout
    }

    const tokenHash = hashToken(token);
    await this.revokeCol.updateOne(
      { TokenHash: tokenHash },
      { $setOnInsert: { TokenHash: tokenHash, ExpireAt: expDate } },
      { upsert: true }
    );

    return { message: "Đăng xuất thành công." };
  }

  // Yêu cầu gửi OTP đặt lại mật khẩu cho cổng tương ứng. Được gọi từ auth.controller.js.
  async requestPasswordReset({ Email, portal = "reader" }) {
    const email = (Email || "").trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new ApiError(400, "Địa chỉ email không hợp lệ.");
    }

    let account = null;
    let userId = null;
    let displayName = "";

    if (portal === "staff") {
      account = await this.staffCol.findOne({ Email: email, Deleted: { $ne: true } });
      if (!account) {
        throw new ApiError(404, "Không tìm thấy tài khoản nhân viên với email này.");
      }
      if (account.ChucVu === ROLES.ADMIN) {
        throw new ApiError(403, "Tài khoản Quản trị viên không sử dụng chức năng đặt lại mật khẩu trực tuyến.");
      }
      userId = account.MaNV;
      displayName = account.HoTen;
    } else {
      account = await this.readerCol.findOne({ Email: email, Deleted: { $ne: true } });
      if (!account) {
        throw new ApiError(404, "Không tìm thấy tài khoản độc giả với email này.");
      }
      if (!account.MatKhau && account.GoogleId) {
        throw new ApiError(400, "Tài khoản đăng nhập qua Google không sử dụng mật khẩu nội bộ.");
      }
      userId = account.MaDocGia;
      displayName = `${account.HoLot} ${account.Ten}`.trim();
    }

    if (account.TrangThai === ACCOUNT_STATUS.KHOA) {
      throw new ApiError(403, "Tài khoản đang bị khóa, không thể đặt lại mật khẩu.");
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = await bcrypt.hash(otp, 10);
    const expireAt = new Date(Date.now() + BUSINESS_RULES.OTP_EXPIRES_MINUTES * 60 * 1000);

    // Đánh dấu các OTP cũ chưa dùng thành Used = true
    await this.resetCol.updateMany(
      { Email: email, Used: false },
      { $set: { Used: true } }
    );

    await this.resetCol.insertOne({
      Email: email,
      OTPCode: otpHash,
      ExpireAt: expireAt,
      Used: false,
      MaNguoiDung: userId,
    });

    const mailResult = await sendOtpEmail(email, otp, displayName);
    return {
      message: mailResult.delivered
        ? "Mã OTP đặt lại mật khẩu đã được gửi về email của bạn."
        : "Đã tạo mã OTP đặt lại mật khẩu (môi trường phát triển chưa cấu hình SMTP, xem log server).",
      devOtp: mailResult.devOtp,
    };
  }

  // Xác nhận OTP và cập nhật mật khẩu. Được gọi từ auth.controller.js.
  async confirmPasswordReset({ Email, OTPCode, MatKhauMoi, portal = "reader" }) {
    const email = (Email || "").trim().toLowerCase();
    const otp = (OTPCode || "").trim();
    const newPassword = MatKhauMoi || "";

    if (!email || !otp || !newPassword) {
      throw new ApiError(400, "Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới.");
    }
    if (newPassword.length < 8) {
      throw new ApiError(400, "Mật khẩu mới phải có tối thiểu 8 ký tự.");
    }

    const tokenDoc = await this.resetCol.findOne(
      { Email: email, Used: false },
      { sort: { ExpireAt: -1, _id: -1 } }
    );
    if (!tokenDoc || tokenDoc.ExpireAt < new Date()) {
      throw new ApiError(400, "Mã OTP không hợp lệ hoặc đã hết hạn.");
    }

    const otpValid = await bcrypt.compare(otp, tokenDoc.OTPCode);
    if (!otpValid) {
      throw new ApiError(400, "Mã OTP không chính xác.");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const now = new Date();

    if (portal === "staff" || tokenDoc.MaNguoiDung?.startsWith("NV-")) {
      const staff = await this.staffCol.findOne({ MaNV: tokenDoc.MaNguoiDung, Deleted: { $ne: true } });
      if (!staff || staff.TrangThai === ACCOUNT_STATUS.KHOA || staff.ChucVu === ROLES.ADMIN) {
        throw new ApiError(403, "Tài khoản không hợp lệ để đặt lại mật khẩu.");
      }
      await this.staffCol.updateOne(
        { MaNV: staff.MaNV },
        { $set: { MatKhau: hashedPassword, UpdatedAt: now }, $inc: { PhienBanToken: 1 } }
      );
      await this.auditService.log({
        hanhDong: "Đặt lại mật khẩu nhân viên",
        chiTiet: `Nhân viên ${staff.HoTen} (${staff.MaNV}) đã đặt lại mật khẩu qua OTP.`,
        loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
        maNV: staff.MaNV,
      });
    } else {
      const reader = await this.readerCol.findOne({ MaDocGia: tokenDoc.MaNguoiDung, Deleted: { $ne: true } });
      if (!reader || reader.TrangThai === ACCOUNT_STATUS.KHOA) {
        throw new ApiError(403, "Tài khoản không hợp lệ để đặt lại mật khẩu.");
      }
      await this.readerCol.updateOne(
        { MaDocGia: reader.MaDocGia },
        { $set: { MatKhau: hashedPassword, UpdatedAt: now }, $inc: { PhienBanToken: 1 } }
      );
      await this.auditService.log({
        hanhDong: "Đặt lại mật khẩu độc giả",
        chiTiet: `Độc giả ${reader.HoLot} ${reader.Ten} (${reader.MaDocGia}) đã đặt lại mật khẩu qua OTP.`,
        loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
        maDocGia: reader.MaDocGia,
      });
    }

    await this.resetCol.updateOne({ _id: tokenDoc._id }, { $set: { Used: true } });
    return { message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." };
  }
}

module.exports = {
  AuthService,
  sanitizeReader,
  sanitizeStaff,
};

const MongoDB = require("../utils/mongodb.util");
const { AuthService } = require("../services/auth.service");
const { extractBearerToken } = require("../middlewares/auth.middleware");

// Tạo tài khoản độc giả bằng thông tin đăng ký. Được gọi từ auth.route.js.
exports.registerReader = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const user = await service.registerReader(req.body);
  return res.status(201).json({ message: "Đăng ký tài khoản thành công.", user });
};

// Xác thực email và mật khẩu của độc giả để cấp phiên. Được gọi từ auth.route.js.
exports.loginReader = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginReader(req.body);
  return res.json(result);
};

// Dùng thông tin xác thực Google để đăng nhập độc giả. Được gọi từ auth.route.js.
exports.loginReaderWithGoogle = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginReaderWithGoogle(req.body);
  return res.json(result);
};

// Xác thực email và mật khẩu của nhân viên để cấp phiên. Được gọi từ auth.route.js.
exports.loginStaff = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginStaff(req.body);
  return res.json(result);
};

// Kết thúc phiên đăng nhập hiện tại. Được gọi từ auth.route.js.
exports.logout = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const token = extractBearerToken(req);
  const result = await service.logout(token);
  return res.json(result);
};

// Yêu cầu gửi OTP đặt lại mật khẩu cho cổng tương ứng. Được gọi từ auth.route.js.
exports.requestPasswordReset = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.requestPasswordReset(req.body);
  return res.json(result);
};

// Xác nhận OTP và cập nhật mật khẩu. Được gọi từ auth.route.js.
exports.confirmPasswordReset = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.confirmPasswordReset(req.body);
  return res.json(result);
};

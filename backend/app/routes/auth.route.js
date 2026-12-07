const express = require("express");
const auth = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rate-limit.middleware");

const router = express.Router();

// POST /api/auth/reader/register dùng để tạo tài khoản độc giả bằng thông tin đăng ký.
router.post("/reader/register", authLimiter, auth.registerReader);
// POST /api/auth/reader/login dùng để xác thực email và mật khẩu của độc giả để cấp phiên.
router.post("/reader/login", authLimiter, auth.loginReader);
// POST /api/auth/reader/google dùng để dùng thông tin xác thực Google để đăng nhập độc giả.
router.post("/reader/google", authLimiter, auth.loginReaderWithGoogle);
// POST /api/auth/staff/login dùng để xác thực email và mật khẩu của nhân viên để cấp phiên.
router.post("/staff/login", authLimiter, auth.loginStaff);
// POST /api/auth/logout dùng để kết thúc phiên đăng nhập hiện tại.
router.post("/logout", authenticate, auth.logout);
// POST /api/auth/password-reset/request dùng để yêu cầu gửi OTP đặt lại mật khẩu cho cổng tương ứng.
router.post("/password-reset/request", authLimiter, auth.requestPasswordReset);
// POST /api/auth/password-reset/confirm dùng để xác nhận OTP và cập nhật mật khẩu.
router.post("/password-reset/confirm", authLimiter, auth.confirmPasswordReset);

module.exports = router;

const express = require("express");
const profile = require("../controllers/profile.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { handleSingleImageUpload } = require("../middlewares/upload.middleware");

const router = express.Router();

// Áp dụng middleware xác thực cho các endpoint bên dưới.
router.use(authenticate);
// GET /api/profile dùng để lấy hồ sơ của tài khoản đang đăng nhập.
router.get("/", profile.getProfile);
// PUT /api/profile dùng để cập nhật thông tin hồ sơ và ảnh đại diện nếu có.
router.put("/", handleSingleImageUpload("AnhDaiDien"), profile.updateProfile);

module.exports = router;

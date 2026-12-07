const express = require("express");
const notification = require("../controllers/notification.controller");
const { authenticate } = require("../middlewares/auth.middleware");

const router = express.Router();

// Áp dụng middleware xác thực cho các endpoint bên dưới.
router.use(authenticate);
// GET /api/notifications dùng để lấy danh sách cho thông báo.
router.get("/", notification.list);
// PATCH /api/notifications/read-all dùng để đánh dấu toàn bộ thông báo của người nhận là đã đọc.
router.patch("/read-all", notification.markAllAsRead);
// PATCH /api/notifications/:maThongBao/read dùng để đánh dấu thông báo theo mã cho người nhận hiện tại.
router.patch("/:maThongBao/read", notification.markAsRead);

module.exports = router;

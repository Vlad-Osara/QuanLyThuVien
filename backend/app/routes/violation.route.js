const express = require("express");
const violation = require("../controllers/violation.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// PayOS Webhook (công khai, xác minh bằng chữ ký checksum)
// POST /api/violations/payos-webhook dùng để nhận webhook PayOS và chuyển sang service xử lý.
router.post("/payos-webhook", violation.payosWebhook);

// Độc giả xem vi phạm và tạo liên kết thanh toán
// GET /api/violations/me dùng để lấy vi phạm của độc giả đang đăng nhập. Vai trò được phép gồm độc giả.
router.get("/me", authenticate, requireRoles(ROLES.USER), violation.listMyViolations);
// POST /api/violations/:maViPham/payos-link dùng để tạo liên kết thanh toán cho vi phạm của độc giả. Vai trò được phép gồm độc giả.
router.post("/:maViPham/payos-link", authenticate, requireRoles(ROLES.USER), violation.createPayment);

module.exports = router;

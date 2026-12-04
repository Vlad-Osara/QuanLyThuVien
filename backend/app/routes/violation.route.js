const express = require("express");
const violation = require("../controllers/violation.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// PayOS Webhook (công khai, xác minh bằng chữ ký checksum)
router.post("/payos-webhook", violation.payosWebhook);

// Độc giả xem vi phạm và tạo liên kết thanh toán
router.get("/me", authenticate, requireRoles(ROLES.USER), violation.listMyViolations);
router.post("/:maViPham/payos-link", authenticate, requireRoles(ROLES.USER), violation.createPayment);

module.exports = router;

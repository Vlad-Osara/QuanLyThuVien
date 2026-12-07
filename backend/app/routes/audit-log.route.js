const express = require("express");
const auditLog = require("../controllers/audit-log.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Áp dụng middleware xác thực và kiểm tra vai trò cho các endpoint bên dưới.
router.use(authenticate, requireRoles(ROLES.ADMIN));
// GET /api/audit-logs dùng để lấy danh sách cho nhật ký kiểm toán.
router.get("/", auditLog.list);

module.exports = router;

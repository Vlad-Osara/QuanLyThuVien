const express = require("express");
const statistics = require("../controllers/statistics.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Áp dụng middleware xác thực và kiểm tra vai trò cho các endpoint bên dưới.
router.use(authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN));
// GET /api/statistics dùng để lấy số liệu tổng quan theo loại thống kê và khoảng thời gian.
router.get("/", statistics.getOverview);
// GET /api/statistics/export dùng để xuất số liệu theo bộ lọc hiện hành thành tệp Excel.
router.get("/export", statistics.exportExcel);

module.exports = router;

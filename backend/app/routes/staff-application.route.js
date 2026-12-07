const express = require("express");
const staffApp = require("../controllers/staff-application.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { applicationLookupLimiter } = require("../middlewares/rate-limit.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Công khai cho ứng viên
// POST /api/staff-applications/apply dùng để tiếp nhận hồ sơ ứng tuyển từ biểu mẫu.
router.post("/apply", staffApp.submit);
// POST /api/staff-applications/lookup dùng để tra cứu hồ sơ ứng tuyển theo thông tin đối chiếu.
router.post("/lookup", applicationLookupLimiter, staffApp.lookup);

// Chỉ ADMIN
// GET /api/staff-applications dùng để lấy danh sách nghiệp vụ theo bộ lọc được truyền vào. Vai trò được phép gồm quản trị viên.
router.get("/", authenticate, requireRoles(ROLES.ADMIN), staffApp.listAll);
// POST /api/staff-applications/:maHoSo/approve dùng để duyệt hồ sơ ứng tuyển và chuyển sang bước xử lý tiếp theo. Vai trò được phép gồm quản trị viên.
router.post("/:maHoSo/approve", authenticate, requireRoles(ROLES.ADMIN), staffApp.approve);
// POST /api/staff-applications/:maHoSo/reject dùng để từ chối hồ sơ ứng tuyển và ghi lý do đi kèm. Vai trò được phép gồm quản trị viên.
router.post("/:maHoSo/reject", authenticate, requireRoles(ROLES.ADMIN), staffApp.reject);

module.exports = router;

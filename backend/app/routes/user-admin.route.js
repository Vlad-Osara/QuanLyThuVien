const express = require("express");
const userAdmin = require("../controllers/user-admin.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Áp dụng middleware xác thực và kiểm tra vai trò cho các endpoint bên dưới.
router.use(authenticate, requireRoles(ROLES.ADMIN));

// GET /api/admin/users dùng để lấy danh sách tài khoản theo bộ lọc và phân trang.
router.get("/", userAdmin.listUsers);
// POST /api/admin/users/:targetId/lock dùng để khóa tài khoản theo mã và lý do quản trị.
router.post("/:targetId/lock", userAdmin.lockUser);
// POST /api/admin/users/:targetId/unlock dùng để mở khóa tài khoản theo mã và lý do quản trị.
router.post("/:targetId/unlock", userAdmin.unlockUser);
// GET /api/admin/users/readers/:maDocGia/violations dùng để lấy vi phạm theo mã độc giả cho quản trị viên.
router.get("/readers/:maDocGia/violations", userAdmin.getReaderViolations);
// POST /api/admin/users/readers/:maDocGia/unblacklist dùng để đưa độc giả ra khỏi danh sách đen và cập nhật điểm tiêu cực.
router.post("/readers/:maDocGia/unblacklist", userAdmin.removeFromBlacklist);
// DELETE /api/admin/users/:targetId dùng để đánh dấu xóa mềm tài khoản đích.
router.delete("/:targetId", userAdmin.softDeleteUser);
// POST /api/admin/users/:targetId/restore dùng để phục hồi tài khoản đã xóa mềm theo mã.
router.post("/:targetId/restore", userAdmin.restoreUser);

module.exports = router;

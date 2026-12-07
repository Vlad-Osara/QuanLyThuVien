const express = require("express");
const publisher = require("../controllers/publisher.controller");
const { authenticate, optionalAuth } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// GET /api/publishers dùng để lấy danh sách cho nhà xuất bản.
router.get("/", optionalAuth, publisher.list);
// POST /api/publishers dùng để tạo bản ghi cho nhà xuất bản. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.create);
// PUT /api/publishers/:maNXB dùng để cập nhật theo mã cho nhà xuất bản. Vai trò được phép gồm nhân viên, quản trị viên.
router.put("/:maNXB", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.update);
// DELETE /api/publishers/:maNXB dùng để xóa mềm theo mã cho nhà xuất bản. Vai trò được phép gồm nhân viên, quản trị viên.
router.delete("/:maNXB", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.softDelete);
// POST /api/publishers/:maNXB/restore dùng để khôi phục theo mã cho nhà xuất bản. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maNXB/restore", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.restore);

module.exports = router;

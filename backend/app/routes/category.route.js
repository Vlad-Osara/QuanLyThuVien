const express = require("express");
const category = require("../controllers/category.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// GET /api/categories dùng để lấy danh sách cho thể loại.
router.get("/", category.list);
// POST /api/categories dùng để tạo bản ghi cho thể loại. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.create);
// PUT /api/categories/:maTheLoai dùng để cập nhật theo mã cho thể loại. Vai trò được phép gồm nhân viên, quản trị viên.
router.put("/:maTheLoai", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.update);
// DELETE /api/categories/:maTheLoai dùng để xóa theo mã cho thể loại. Vai trò được phép gồm nhân viên, quản trị viên.
router.delete("/:maTheLoai", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.remove);

module.exports = router;

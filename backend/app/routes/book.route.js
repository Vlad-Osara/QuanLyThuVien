const express = require("express");
const book = require("../controllers/book.controller");
const { authenticate, optionalAuth } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { handleSingleImageUpload } = require("../middlewares/upload.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// GET /api/books dùng để tìm sách theo bộ lọc và tham số phân trang.
router.get("/", optionalAuth, book.search);
// GET /api/books/:maSach dùng để lấy chi tiết sách theo mã.
router.get("/:maSach", optionalAuth, book.findOne);

// POST /api/books dùng để tạo bản ghi cho danh mục sách. Vai trò được phép gồm nhân viên, quản trị viên.
router.post(
  "/",
  authenticate,
  requireRoles(ROLES.STAFF, ROLES.ADMIN),
  handleSingleImageUpload("HinhAnh"),
  book.create
);
// PUT /api/books/:maSach dùng để cập nhật theo mã cho danh mục sách. Vai trò được phép gồm nhân viên, quản trị viên.
router.put(
  "/:maSach",
  authenticate,
  requireRoles(ROLES.STAFF, ROLES.ADMIN),
  handleSingleImageUpload("HinhAnh"),
  book.update
);
// DELETE /api/books/:maSach dùng để xóa mềm theo mã cho danh mục sách. Vai trò được phép gồm nhân viên, quản trị viên.
router.delete("/:maSach", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), book.softDelete);
// POST /api/books/:maSach/restore dùng để khôi phục theo mã cho danh mục sách. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maSach/restore", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), book.restore);

module.exports = router;

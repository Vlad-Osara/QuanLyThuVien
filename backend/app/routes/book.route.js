const express = require("express");
const book = require("../controllers/book.controller");
const { authenticate, optionalAuth } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { handleSingleImageUpload } = require("../middlewares/upload.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.get("/", optionalAuth, book.search);
router.get("/:maSach", optionalAuth, book.findOne);

router.post(
  "/",
  authenticate,
  requireRoles(ROLES.STAFF, ROLES.ADMIN),
  handleSingleImageUpload("HinhAnh"),
  book.create
);
router.put(
  "/:maSach",
  authenticate,
  requireRoles(ROLES.STAFF, ROLES.ADMIN),
  handleSingleImageUpload("HinhAnh"),
  book.update
);
router.delete("/:maSach", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), book.softDelete);
router.post("/:maSach/restore", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), book.restore);

module.exports = router;

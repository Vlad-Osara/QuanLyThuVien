const express = require("express");
const borrow = require("../controllers/borrow.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Độc giả
// POST /api/borrows dùng để tạo yêu cầu mượn sách của độc giả. Vai trò được phép gồm độc giả.
router.post("/", authenticate, requireRoles(ROLES.USER), borrow.createBorrow);
// GET /api/borrows/me dùng để lấy danh sách phiếu mượn của độc giả đang đăng nhập. Vai trò được phép gồm độc giả.
router.get("/me", authenticate, requireRoles(ROLES.USER), borrow.listMyBorrows);
// POST /api/borrows/:maPhieuMuon/cancel dùng để hủy yêu cầu mượn của độc giả theo mã phiếu. Vai trò được phép gồm độc giả.
router.post("/:maPhieuMuon/cancel", authenticate, requireRoles(ROLES.USER), borrow.cancelMyBorrow);
// POST /api/borrows/:maPhieuMuon/extend dùng để gia hạn phiếu mượn của độc giả đang đăng nhập. Vai trò được phép gồm độc giả.
router.post("/:maPhieuMuon/extend", authenticate, requireRoles(ROLES.USER), borrow.extendMyBorrow);

// Nhân viên & Quản trị viên
// GET /api/borrows dùng để lấy phiếu mượn cho nhân viên theo trạng thái, từ khóa và trang. Vai trò được phép gồm nhân viên, quản trị viên.
router.get("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.listAllForStaff);
// POST /api/borrows/:maPhieuMuon/approve dùng để duyệt phiếu mượn và chuyển sang bước xử lý tiếp theo. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maPhieuMuon/approve", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.approve);
// POST /api/borrows/:maPhieuMuon/reject dùng để từ chối phiếu mượn và ghi lý do đi kèm. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maPhieuMuon/reject", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.reject);
// POST /api/borrows/:maPhieuMuon/deliver dùng để xác nhận giao sách để bắt đầu thời hạn mượn. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maPhieuMuon/deliver", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.deliver);
// POST /api/borrows/:maPhieuMuon/return dùng để xác nhận trả sách và xử lý quá hạn nếu có. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maPhieuMuon/return", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.confirmReturn);
// POST /api/borrows/:maPhieuMuon/loss-damage dùng để ghi nhận mất hoặc hỏng theo mức độ do nhân viên nhập. Vai trò được phép gồm nhân viên, quản trị viên.
router.post("/:maPhieuMuon/loss-damage", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.reportLossOrDamage);

module.exports = router;

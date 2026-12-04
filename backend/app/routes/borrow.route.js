const express = require("express");
const borrow = require("../controllers/borrow.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Độc giả
router.post("/", authenticate, requireRoles(ROLES.USER), borrow.createBorrow);
router.get("/me", authenticate, requireRoles(ROLES.USER), borrow.listMyBorrows);
router.post("/:maPhieuMuon/cancel", authenticate, requireRoles(ROLES.USER), borrow.cancelMyBorrow);
router.post("/:maPhieuMuon/extend", authenticate, requireRoles(ROLES.USER), borrow.extendMyBorrow);

// Nhân viên & Quản trị viên
router.get("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.listAllForStaff);
router.post("/:maPhieuMuon/approve", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.approve);
router.post("/:maPhieuMuon/reject", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.reject);
router.post("/:maPhieuMuon/deliver", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.deliver);
router.post("/:maPhieuMuon/return", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.confirmReturn);
router.post("/:maPhieuMuon/loss-damage", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), borrow.reportLossOrDamage);

module.exports = router;

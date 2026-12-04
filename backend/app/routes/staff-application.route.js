const express = require("express");
const staffApp = require("../controllers/staff-application.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { applicationLookupLimiter } = require("../middlewares/rate-limit.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

// Công khai cho ứng viên
router.post("/apply", staffApp.submit);
router.post("/lookup", applicationLookupLimiter, staffApp.lookup);

// Chỉ ADMIN
router.get("/", authenticate, requireRoles(ROLES.ADMIN), staffApp.listAll);
router.post("/:maHoSo/approve", authenticate, requireRoles(ROLES.ADMIN), staffApp.approve);
router.post("/:maHoSo/reject", authenticate, requireRoles(ROLES.ADMIN), staffApp.reject);

module.exports = router;

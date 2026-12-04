const express = require("express");
const auditLog = require("../controllers/audit-log.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.use(authenticate, requireRoles(ROLES.ADMIN));
router.get("/", auditLog.list);

module.exports = router;

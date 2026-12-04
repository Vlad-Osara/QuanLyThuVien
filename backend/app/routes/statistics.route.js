const express = require("express");
const statistics = require("../controllers/statistics.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.use(authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN));
router.get("/", statistics.getOverview);
router.get("/export", statistics.exportExcel);

module.exports = router;

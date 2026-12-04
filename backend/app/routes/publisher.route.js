const express = require("express");
const publisher = require("../controllers/publisher.controller");
const { authenticate, optionalAuth } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.get("/", optionalAuth, publisher.list);
router.post("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.create);
router.put("/:maNXB", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.update);
router.delete("/:maNXB", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.softDelete);
router.post("/:maNXB/restore", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), publisher.restore);

module.exports = router;

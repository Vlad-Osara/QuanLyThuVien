const express = require("express");
const userAdmin = require("../controllers/user-admin.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.use(authenticate, requireRoles(ROLES.ADMIN));

router.get("/", userAdmin.listUsers);
router.post("/:targetId/lock", userAdmin.lockUser);
router.post("/:targetId/unlock", userAdmin.unlockUser);
router.get("/readers/:maDocGia/violations", userAdmin.getReaderViolations);
router.post("/readers/:maDocGia/unblacklist", userAdmin.removeFromBlacklist);
router.delete("/:targetId", userAdmin.softDeleteUser);
router.post("/:targetId/restore", userAdmin.restoreUser);

module.exports = router;

const express = require("express");
const category = require("../controllers/category.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRoles } = require("../middlewares/role.middleware");
const { ROLES } = require("../utils/constants");

const router = express.Router();

router.get("/", category.list);
router.post("/", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.create);
router.put("/:maTheLoai", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.update);
router.delete("/:maTheLoai", authenticate, requireRoles(ROLES.STAFF, ROLES.ADMIN), category.remove);

module.exports = router;

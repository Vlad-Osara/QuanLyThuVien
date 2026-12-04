const express = require("express");
const profile = require("../controllers/profile.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { handleSingleImageUpload } = require("../middlewares/upload.middleware");

const router = express.Router();

router.use(authenticate);
router.get("/", profile.getProfile);
router.put("/", handleSingleImageUpload("AnhDaiDien"), profile.updateProfile);

module.exports = router;

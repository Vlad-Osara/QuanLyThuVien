const express = require("express");
const notification = require("../controllers/notification.controller");
const { authenticate } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(authenticate);
router.get("/", notification.list);
router.patch("/read-all", notification.markAllAsRead);
router.patch("/:maThongBao/read", notification.markAsRead);

module.exports = router;

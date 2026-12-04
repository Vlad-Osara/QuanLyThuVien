const express = require("express");
const auth = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rate-limit.middleware");

const router = express.Router();

router.post("/reader/register", authLimiter, auth.registerReader);
router.post("/reader/login", authLimiter, auth.loginReader);
router.post("/reader/google", authLimiter, auth.loginReaderWithGoogle);
router.post("/staff/login", authLimiter, auth.loginStaff);
router.post("/logout", authenticate, auth.logout);
router.post("/password-reset/request", authLimiter, auth.requestPasswordReset);
router.post("/password-reset/confirm", authLimiter, auth.confirmPasswordReset);

module.exports = router;

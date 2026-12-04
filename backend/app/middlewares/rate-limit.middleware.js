const rateLimit = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Quá nhiều yêu cầu xác thực trong thời gian ngắn. Vui lòng thử lại sau ít phút.",
  },
});

const applicationLookupLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Bạn đã tra cứu hồ sơ quá số lần cho phép trong thời gian ngắn. Vui lòng thử lại sau 5 phút.",
  },
});

module.exports = {
  authLimiter,
  applicationLookupLimiter,
};

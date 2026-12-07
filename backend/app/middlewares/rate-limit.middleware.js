const rateLimit = require("express-rate-limit");

// Áp dụng hạn mức cho các endpoint xác thực.
const authLimiter = rateLimit({
  // Khoảng thời gian cộng dồn yêu cầu, tính bằng mili giây.
  windowMs: 15 * 60 * 1000,
  // Số yêu cầu tối đa trong một cửa sổ giới hạn.
  max: 30,
  // Bật header chuẩn để client biết hạn mức gọi API.
  standardHeaders: true,
  // Điều khiển việc gửi header X-RateLimit đời cũ.
  legacyHeaders: false,
  // Nội dung JSON được gửi khi phía gọi vượt hạn mức.
  message: {
    message: "Quá nhiều yêu cầu xác thực trong thời gian ngắn. Vui lòng thử lại sau ít phút.",
  },
});

// Áp dụng hạn mức riêng cho tra cứu hồ sơ ứng tuyển.
const applicationLookupLimiter = rateLimit({
  // Khoảng thời gian cộng dồn yêu cầu, tính bằng mili giây.
  windowMs: 5 * 60 * 1000,
  // Số yêu cầu tối đa trong một cửa sổ giới hạn.
  max: 10,
  // Bật header chuẩn để client biết hạn mức gọi API.
  standardHeaders: true,
  // Điều khiển việc gửi header X-RateLimit đời cũ.
  legacyHeaders: false,
  // Nội dung JSON được gửi khi phía gọi vượt hạn mức.
  message: {
    message: "Bạn đã tra cứu hồ sơ quá số lần cho phép trong thời gian ngắn. Vui lòng thử lại sau 5 phút.",
  },
});

module.exports = {
  authLimiter,
  applicationLookupLimiter,
};

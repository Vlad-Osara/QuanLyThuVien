// Mang mã HTTP, nội dung và chi tiết lỗi đến middleware xử lý lỗi trong app.js.
class ApiError extends Error {
  // Lưu mã HTTP, nội dung và chi tiết lỗi để Express tạo phản hồi. Được gọi từ auth.service.js, book.service.js,..
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    if (details) {
      this.details = details;
    }
  }
}

module.exports = ApiError;

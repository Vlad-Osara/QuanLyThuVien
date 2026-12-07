const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const config = require("./app/config");
const ApiError = require("./app/api-error");

const authRouter = require("./app/routes/auth.route");
const profileRouter = require("./app/routes/profile.route");
const bookRouter = require("./app/routes/book.route");
const publisherRouter = require("./app/routes/publisher.route");
const categoryRouter = require("./app/routes/category.route");
const borrowRouter = require("./app/routes/borrow.route");
const violationRouter = require("./app/routes/violation.route");
const notificationRouter = require("./app/routes/notification.route");
const auditLogRouter = require("./app/routes/audit-log.route");
const staffAppRouter = require("./app/routes/staff-application.route");
const userAdminRouter = require("./app/routes/user-admin.route");
const statisticsRouter = require("./app/routes/statistics.route");

const app = express();

// Thêm các header bảo mật HTTP trước khi chuyển yêu cầu tới API.
app.use(helmet());
app.use(
  // Khai báo origin được phép gửi yêu cầu trình duyệt đến backend.
  cors({
    // Cho phép hai cổng cấu hình và địa chỉ máy phát triển.
    origin: [config.app.readerUrl, config.app.staffUrl, "http://localhost:3001", "http://localhost:3002"],
    // Cho phép trình duyệt gửi thông tin xác thực theo cấu hình CORS.
    credentials: true,
  })
);
// Đọc JSON cho API, giới hạn thân yêu cầu ở 10 MB.
app.use(express.json({ limit: "10mb" }));
// Đọc dữ liệu form URL-encoded, cho phép cấu trúc lồng nhau.
app.use(express.urlencoded({ extended: true }));

// Trả thông tin API ở đường dẫn gốc để kiểm tra máy chủ HTTP.
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Library Book Management System API.",
    version: "1.0.0",
  });
});

// Gắn các endpoint xác thực và phiên đăng nhập dưới tiền tố /api/auth.
app.use("/api/auth", authRouter);
// Gắn các endpoint hồ sơ tài khoản dưới tiền tố /api/profile.
app.use("/api/profile", profileRouter);
// Gắn các endpoint danh mục sách dưới tiền tố /api/books.
app.use("/api/books", bookRouter);
// Gắn các endpoint nhà xuất bản dưới tiền tố /api/publishers.
app.use("/api/publishers", publisherRouter);
// Gắn các endpoint thể loại dưới tiền tố /api/categories.
app.use("/api/categories", categoryRouter);
// Gắn các endpoint phiếu mượn và trả sách dưới tiền tố /api/borrows.
app.use("/api/borrows", borrowRouter);
// Gắn các endpoint vi phạm và thanh toán dưới tiền tố /api/violations.
app.use("/api/violations", violationRouter);
// Gắn các endpoint thông báo dưới tiền tố /api/notifications.
app.use("/api/notifications", notificationRouter);
// Gắn các endpoint nhật ký kiểm toán dưới tiền tố /api/audit-logs.
app.use("/api/audit-logs", auditLogRouter);
// Gắn các endpoint hồ sơ ứng tuyển nhân viên dưới tiền tố /api/staff-applications.
app.use("/api/staff-applications", staffAppRouter);
// Gắn các endpoint quản trị tài khoản dưới tiền tố /api/admin/users.
app.use("/api/admin/users", userAdminRouter);
// Gắn các endpoint thống kê dưới tiền tố /api/statistics.
app.use("/api/statistics", statisticsRouter);

// Chuyển URL chưa có route sang handler lỗi dưới dạng HTTP 404.
app.use((req, res, next) => {
  return next(new ApiError(404, "Resource not found"));
});

// Chuẩn hóa lỗi thành JSON cho hai cổng và ghi log lỗi 500.
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const payload = {
    message: err.message || "Internal Server Error",
  };
  if (err.details) payload.details = err.details;
  if (statusCode === 500) {
    console.error("[SERVER ERROR]", err);
  }
  return res.status(statusCode).json(payload);
});

module.exports = app;

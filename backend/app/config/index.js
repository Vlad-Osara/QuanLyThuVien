// Nạp biến từ tệp .env trước khi đọc cấu hình backend.
require("dotenv").config();

const config = {
  app: {
    // Cổng HTTP mà server.js mở cho API Express.
    port: process.env.PORT || 3000,
    // Tên môi trường thực thi được đọc vào config.app.env.
    env: process.env.NODE_ENV || "development",
    // Origin được CORS cho phép và dùng để tạo URL quay về từ PayOS.
    readerUrl: process.env.READER_FRONTEND_URL || "http://localhost:3001",
    // Origin cổng nhân viên được CORS cho phép.
    staffUrl: process.env.STAFF_FRONTEND_URL || "http://localhost:3002",
  },
  db: {
    // Chuỗi kết nối MongoDB kèm tên database, dùng lúc backend khởi động.
    uri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/quanlythuvien",
  },
  jwt: {
    // Khóa dùng để ký và xác minh JWT, cần giá trị bí mật riêng khi triển khai.
    secret: process.env.JWT_SECRET || "dev_library_secret_change_in_production",
    // Thời hạn JWT do AuthService cấp, ví dụ 7d là bảy ngày.
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  admin: {
    // Email của quản trị viên được seedInitialData dùng khi tạo tài khoản mặc định.
    email: process.env.DEFAULT_ADMIN_EMAIL || "admin@library.edu.vn",
    // Mật khẩu quản trị ban đầu, cần thay giá trị mẫu khi triển khai.
    password: process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123456",
    // Họ tên hiển thị của tài khoản quản trị khởi tạo.
    name: process.env.DEFAULT_ADMIN_NAME || "Quản trị viên Hệ thống",
    // Số điện thoại của tài khoản quản trị khởi tạo.
    phone: process.env.DEFAULT_ADMIN_PHONE || "0900000001",
  },
  google: {
    // Client ID dùng xác minh ID token Google, phải khớp VITE_GOOGLE_CLIENT_ID.
    clientId: process.env.GOOGLE_CLIENT_ID || "",
  },
  cloudinary: {
    // Tên cloud mà tiện ích tải ảnh bìa và ảnh đại diện sử dụng.
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    // API key dùng cùng tên cloud để xác thực yêu cầu tải ảnh.
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    // Khóa bí mật Cloudinary chỉ dùng ở backend.
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  smtp: {
    // Máy chủ gửi email OTP qua Nodemailer.
    host: process.env.SMTP_HOST || "",
    // Cổng SMTP, được chuyển sang kiểu số ở backend.
    port: Number(process.env.SMTP_PORT || 587),
    // Chuỗi true bật TLS ngay khi kết nối SMTP, thường dùng với cổng 465.
    secure: process.env.SMTP_SECURE === "true",
    // Tên đăng nhập máy chủ SMTP.
    user: process.env.SMTP_USER || "",
    // Mật khẩu hoặc mật khẩu ứng dụng SMTP, chỉ đặt ở backend.
    pass: process.env.SMTP_PASS || "",
    // Tên hiển thị và địa chỉ gửi trên email OTP.
    from: process.env.SMTP_FROM || "Library System <no-reply@library.local>",
  },
  payos: {
    // Định danh kênh thanh toán dùng trong yêu cầu gửi PayOS.
    clientId: process.env.PAYOS_CLIENT_ID || "",
    // Khóa API gửi khi tạo hoặc hủy liên kết PayOS.
    apiKey: process.env.PAYOS_API_KEY || "",
    // Khóa riêng để ký yêu cầu và đối chiếu chữ ký webhook.
    checksumKey: process.env.PAYOS_CHECKSUM_KEY || "",
    // URL gốc của API PayOS dùng trong tiện ích thanh toán.
    apiUrl: process.env.PAYOS_API_URL || "https://api-merchant.payos.vn",
  },
};

module.exports = config;

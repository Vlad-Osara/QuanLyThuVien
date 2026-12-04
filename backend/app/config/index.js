require("dotenv").config();

const config = {
  app: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || "development",
    readerUrl: process.env.READER_FRONTEND_URL || "http://localhost:3001",
    staffUrl: process.env.STAFF_FRONTEND_URL || "http://localhost:3002",
  },
  db: {
    uri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/quanlythuvien",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "dev_library_secret_change_in_production",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  admin: {
    email: process.env.DEFAULT_ADMIN_EMAIL || "admin@library.edu.vn",
    password: process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123456",
    name: process.env.DEFAULT_ADMIN_NAME || "Quản trị viên Hệ thống",
    phone: process.env.DEFAULT_ADMIN_PHONE || "0900000001",
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "Library System <no-reply@library.local>",
  },
  payos: {
    clientId: process.env.PAYOS_CLIENT_ID || "",
    apiKey: process.env.PAYOS_API_KEY || "",
    checksumKey: process.env.PAYOS_CHECKSUM_KEY || "",
    apiUrl: process.env.PAYOS_API_URL || "https://api-merchant.payos.vn",
  },
};

module.exports = config;

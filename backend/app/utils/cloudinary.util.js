const { v2: cloudinary } = require("cloudinary");
const config = require("../config");
const ApiError = require("../api-error");

// Kiểm tra thông tin kết nối Cloudinary trước khi tải ảnh.
function isCloudinaryConfigured() {
  return (
    config.cloudinary.cloudName &&
    config.cloudinary.apiKey &&
    config.cloudinary.apiSecret &&
    !config.cloudinary.cloudName.startsWith("your_")
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

// Gửi buffer ảnh tới Cloudinary và lấy kết quả tải lên. Được gọi từ book.service.js, profile.service.js.
async function uploadImageBuffer(buffer, folder = "quanlythuvien", mimetype = "image/jpeg") {
  if (!buffer) return null;

  if (!isCloudinaryConfigured()) {
    // Fallback an toàn khi chưa điền key Cloudinary: lưu data URI tạm hoặc báo cấu hình
    if (config.app.env === "production") {
      throw new ApiError(500, "Chưa cấu hình dịch vụ Cloudinary để tải ảnh lên.");
    }
    const base64 = buffer.toString("base64");
    return `data:${mimetype};base64,${base64}`;
  }

  return await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(500, `Lỗi tải ảnh lên Cloudinary: ${error.message}`));
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

module.exports = {
  isCloudinaryConfigured,
  uploadImageBuffer,
};

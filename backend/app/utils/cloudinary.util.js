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

// Trích xuất public_id từ URL Cloudinary để phục vụ xóa ảnh cũ.
function extractPublicIdFromUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  if (!imageUrl.includes("res.cloudinary.com") || !imageUrl.includes("/upload/")) {
    return null;
  }

  const afterUpload = imageUrl.split("/upload/")[1]?.split("?")[0];
  if (!afterUpload) return null;

  const segments = afterUpload.split("/").filter(Boolean);
  const versionIndex = segments.findIndex((seg) => /^v\d+$/.test(seg));
  const publicIdSegments = versionIndex >= 0 ? segments.slice(versionIndex + 1) : segments;
  if (!publicIdSegments.length) return null;

  const joined = publicIdSegments.join("/").replace(/\.[^/.]+$/, "");
  try {
    return decodeURIComponent(joined);
  } catch {
    return joined;
  }
}

// Xóa ảnh cũ trên Cloudinary theo URL. Lỗi xóa không làm gián đoạn nghiệp vụ chính.
async function deleteImageByUrl(imageUrl) {
  if (!isCloudinaryConfigured() || !imageUrl) return false;
  const publicId = extractPublicIdFromUrl(imageUrl);
  if (!publicId) return false;

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    return true;
  } catch (err) {
    console.warn(`[CLOUDINARY] Không thể xóa ảnh cũ (${publicId}):`, err.message);
    return false;
  }
}

module.exports = {
  isCloudinaryConfigured,
  uploadImageBuffer,
  extractPublicIdFromUrl,
  deleteImageByUrl,
};

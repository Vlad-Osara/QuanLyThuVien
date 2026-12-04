const multer = require("multer");
const ApiError = require("../api-error");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP."));
    }
    return cb(null, true);
  },
});

function handleSingleImageUpload(fieldName = "image") {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
          return next(new ApiError(400, "Kích thước ảnh vượt quá giới hạn 5MB."));
        }
        return next(err instanceof ApiError ? err : new ApiError(400, err.message));
      }
      return next();
    });
  };
}

module.exports = { handleSingleImageUpload };

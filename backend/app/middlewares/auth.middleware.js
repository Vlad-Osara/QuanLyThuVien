const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const config = require("../config");
const ApiError = require("../api-error");
const MongoDB = require("../utils/mongodb.util");
const { COLLECTIONS, ROLES, ACCOUNT_STATUS } = require("../utils/constants");

// Băm token để đối chiếu danh sách token đã thu hồi. Được gọi từ auth.service.js.
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Đọc token Bearer từ header Authorization. Được gọi từ auth.controller.js.
function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim();
}

// Xác minh JWT và đối chiếu trạng thái tài khoản hiện tại.
async function resolveUserFromToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret);
  } catch {
    throw new ApiError(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
  }

  const db = MongoDB.getDb();
  const tokenHash = hashToken(token);
  const revoked = await db.collection(COLLECTIONS.JWTREVOCATIONS).findOne({ TokenHash: tokenHash });
  if (revoked) {
    throw new ApiError(401, "Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.");
  }

  let account = null;
  if (decoded.role === ROLES.USER) {
    account = await db.collection(COLLECTIONS.DOCGIA).findOne({ MaDocGia: decoded.userId });
  } else if (decoded.role === ROLES.STAFF || decoded.role === ROLES.ADMIN) {
    account = await db.collection(COLLECTIONS.NHANVIEN).findOne({ MaNV: decoded.userId });
  }

  if (!account || account.Deleted === true) {
    throw new ApiError(401, "Tài khoản không tồn tại hoặc đã bị xóa.");
  }

  if (account.TrangThai === ACCOUNT_STATUS.KHOA) {
    throw new ApiError(403, "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ thư viện.");
  }

  if ((account.PhienBanToken || 1) !== (decoded.tokenVersion || 1)) {
    throw new ApiError(401, "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.");
  }

  return {
    userId: decoded.userId,
    role: decoded.role === ROLES.USER ? ROLES.USER : account.ChucVu,
    email: account.Email,
    token,
    tokenHash,
    exp: decoded.exp,
    account,
  };
}

// Yêu cầu danh tính hợp lệ trước khi chuyển đến handler.
async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new ApiError(401, "Vui lòng đăng nhập để tiếp tục."));
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (error) {
    return next(error);
  }
}

// Gắn danh tính nếu xác thực được, phục vụ route có thể truy cập công khai.
async function optionalAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();
    req.user = await resolveUserFromToken(token);
    return next();
  } catch {
    return next();
  }
}

module.exports = {
  hashToken,
  extractBearerToken,
  authenticate,
  optionalAuth,
};

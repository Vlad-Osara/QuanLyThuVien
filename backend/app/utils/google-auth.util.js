const { OAuth2Client } = require("google-auth-library");
const config = require("../config");
const ApiError = require("../api-error");

// Kiểm tra đã có Google Client ID để xác minh đăng nhập hay chưa.
function isGoogleConfigured() {
  return (
    config.google.clientId && config.google.clientId.trim() !== ""
  );
}

const oauthClient = new OAuth2Client(config.google.clientId || undefined);

// Xác minh ID token do Google cấp cho ứng dụng. Được gọi từ auth.service.js.
async function verifyGoogleIdToken(idToken) {
  if (!idToken) {
    throw new ApiError(400, "Thiếu Google ID Token.");
  }
  if (!isGoogleConfigured()) {
    throw new ApiError(
      500,
      "Chưa cấu hình GOOGLE_CLIENT_ID trên máy chủ. Vui lòng cập nhật file .env."
    );
  }

  try {
    const ticket = await oauthClient.verifyIdToken({
      idToken,
      audience: config.google.clientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
      throw new ApiError(401, "Tài khoản Google chưa xác minh email hoặc token không hợp lệ.");
    }
    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email.split("@")[0],
      givenName: payload.given_name || "",
      familyName: payload.family_name || "",
      picture: payload.picture || "",
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, "Google ID Token không hợp lệ hoặc đã hết hạn.");
  }
}

module.exports = {
  isGoogleConfigured,
  verifyGoogleIdToken,
};

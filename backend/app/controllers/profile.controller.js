const MongoDB = require("../utils/mongodb.util");
const ProfileService = require("../services/profile.service");

// Lấy hồ sơ của tài khoản đang đăng nhập. Được gọi từ profile.route.js.
exports.getProfile = async (req, res) => {
  const service = new ProfileService(MongoDB.client);
  const profile = service.getProfile(req.user);
  return res.json(profile);
};

// Cập nhật thông tin hồ sơ và ảnh đại diện nếu có. Được gọi từ profile.route.js.
exports.updateProfile = async (req, res) => {
  const service = new ProfileService(MongoDB.client);
  const updated = await service.updateProfile(req.user, req.body, req.file);
  return res.json({ message: "Cập nhật hồ sơ thành công.", user: updated });
};

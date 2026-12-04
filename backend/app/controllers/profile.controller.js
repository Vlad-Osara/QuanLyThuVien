const MongoDB = require("../utils/mongodb.util");
const ProfileService = require("../services/profile.service");

exports.getProfile = async (req, res) => {
  const service = new ProfileService(MongoDB.client);
  const profile = service.getProfile(req.user);
  return res.json(profile);
};

exports.updateProfile = async (req, res) => {
  const service = new ProfileService(MongoDB.client);
  const updated = await service.updateProfile(req.user, req.body, req.file);
  return res.json({ message: "Cập nhật hồ sơ thành công.", user: updated });
};

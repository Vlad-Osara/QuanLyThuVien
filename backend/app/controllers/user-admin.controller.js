const MongoDB = require("../utils/mongodb.util");
const UserAdminService = require("../services/user-admin.service");

exports.listUsers = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.listUsers({
    q: req.query.q,
    role: req.query.role,
    status: req.query.status,
    deleted: req.query.deleted,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

exports.lockUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.lockOrUnlock({
    targetId: req.params.targetId,
    action: "lock",
    reason: req.body.LyDo,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

exports.unlockUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.lockOrUnlock({
    targetId: req.params.targetId,
    action: "unlock",
    reason: req.body.LyDo,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

exports.getReaderViolations = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.getReaderViolationsForAdmin(req.params.maDocGia);
  return res.json(result);
};

exports.removeFromBlacklist = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const reader = await service.removeFromBlacklist({
    maDocGia: req.params.maDocGia,
    diemTieuCucMoi: req.body.DiemTieuCucMoi,
    lyDo: req.body.LyDo,
    adminMaNV: req.user.userId,
  });
  return res.json({ message: "Đã gỡ độc giả khỏi danh sách đen.", reader });
};

exports.softDeleteUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.softDeleteUser({
    targetId: req.params.targetId,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

exports.restoreUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.restoreUser({
    targetId: req.params.targetId,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

const MongoDB = require("../utils/mongodb.util");
const UserAdminService = require("../services/user-admin.service");

// Lấy danh sách tài khoản theo bộ lọc và phân trang. Được gọi từ user-admin.route.js.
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

// Khóa tài khoản theo mã và lý do quản trị. Được gọi từ user-admin.route.js.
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

// Mở khóa tài khoản theo mã và lý do quản trị. Được gọi từ user-admin.route.js.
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

// Lấy vi phạm theo mã độc giả cho quản trị viên. Được gọi từ user-admin.route.js.
exports.getReaderViolations = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.getReaderViolationsForAdmin(req.params.maDocGia);
  return res.json(result);
};

// Đưa độc giả ra khỏi danh sách đen và cập nhật điểm tiêu cực. Được gọi từ user-admin.route.js.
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

// Đánh dấu xóa mềm tài khoản đích. Được gọi từ user-admin.route.js.
exports.softDeleteUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.softDeleteUser({
    targetId: req.params.targetId,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

// Phục hồi tài khoản đã xóa mềm theo mã. Được gọi từ user-admin.route.js.
exports.restoreUser = async (req, res) => {
  const service = new UserAdminService(MongoDB.client);
  const result = await service.restoreUser({
    targetId: req.params.targetId,
    adminMaNV: req.user.userId,
  });
  return res.json(result);
};

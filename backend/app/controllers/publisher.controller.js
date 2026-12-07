const MongoDB = require("../utils/mongodb.util");
const PublisherService = require("../services/publisher.service");
const { ROLES } = require("../utils/constants");

// Lấy danh sách nhà xuất bản. Được gọi từ publisher.route.js.
exports.list = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const isStaffOrAdmin = req.user && [ROLES.STAFF, ROLES.ADMIN].includes(req.user.role);
  const wantDeleted = isStaffOrAdmin && req.query.deleted === "true";
  const items = await service.list({ q: req.query.q, deleted: wantDeleted });
  return res.json(items);
};

// Tạo nhà xuất bản từ dữ liệu đầu vào. Được gọi từ publisher.route.js.
exports.create = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.create(req.body, req.user.userId);
  return res.status(201).json(doc);
};

// Cập nhật nhà xuất bản theo dữ liệu được gửi. Được gọi từ publisher.route.js.
exports.update = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.update(req.params.maNXB, req.body, req.user.userId);
  return res.json(doc);
};

// Đánh dấu xóa mềm nhà xuất bản. Được gọi từ publisher.route.js.
exports.softDelete = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const result = await service.softDelete(req.params.maNXB, req.user.userId);
  return res.json(result);
};

// Khôi phục nhà xuất bản đã xóa mềm. Được gọi từ publisher.route.js.
exports.restore = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.restore(req.params.maNXB, req.user.userId);
  return res.json({ message: "Khôi phục nhà xuất bản thành công.", publisher: doc });
};

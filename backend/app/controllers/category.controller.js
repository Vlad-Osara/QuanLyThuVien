const MongoDB = require("../utils/mongodb.util");
const CategoryService = require("../services/category.service");

// Lấy danh sách thể loại. Được gọi từ category.route.js.
exports.list = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const items = await service.list({ q: req.query.q });
  return res.json(items);
};

// Tạo thể loại từ dữ liệu đầu vào. Được gọi từ category.route.js.
exports.create = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const doc = await service.create(req.body, req.user.userId);
  return res.status(201).json(doc);
};

// Cập nhật thể loại theo dữ liệu được gửi. Được gọi từ category.route.js.
exports.update = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const doc = await service.update(req.params.maTheLoai, req.body, req.user.userId);
  return res.json(doc);
};

// Xóa thể loại. Được gọi từ category.route.js.
exports.remove = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const result = await service.remove(req.params.maTheLoai, req.user.userId);
  return res.json(result);
};

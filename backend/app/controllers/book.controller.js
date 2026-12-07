const MongoDB = require("../utils/mongodb.util");
const BookService = require("../services/book.service");
const { ROLES } = require("../utils/constants");

// Tìm sách theo bộ lọc và tham số phân trang. Được gọi từ book.route.js.
exports.search = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const isStaffOrAdmin = req.user && [ROLES.STAFF, ROLES.ADMIN].includes(req.user.role);
  const wantDeleted = isStaffOrAdmin && req.query.deleted === "true";

  const result = await service.search({
    q: req.query.q,
    maTheLoai: req.query.maTheLoai,
    maNXB: req.query.maNXB,
    inStockOnly: req.query.inStockOnly,
    priceRange: req.query.priceRange,
    deleted: wantDeleted,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

// Lấy chi tiết sách theo mã. Được gọi từ book.route.js.
exports.findOne = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const isStaffOrAdmin = req.user && [ROLES.STAFF, ROLES.ADMIN].includes(req.user.role);
  const book = await service.findByCode(req.params.maSach, isStaffOrAdmin && req.query.includeDeleted === "true");
  return res.json(book);
};

// Tạo sách từ dữ liệu đầu vào. Được gọi từ book.route.js.
exports.create = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const book = await service.create(req.body, req.file, req.user.userId);
  return res.status(201).json(book);
};

// Cập nhật sách theo dữ liệu được gửi. Được gọi từ book.route.js.
exports.update = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const book = await service.update(req.params.maSach, req.body, req.file, req.user.userId);
  return res.json(book);
};

// Đánh dấu xóa mềm sách. Được gọi từ book.route.js.
exports.softDelete = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const result = await service.softDelete(req.params.maSach, req.user.userId);
  return res.json(result);
};

// Khôi phục sách đã xóa mềm. Được gọi từ book.route.js.
exports.restore = async (req, res) => {
  const service = new BookService(MongoDB.client);
  const book = await service.restore(req.params.maSach, req.user.userId);
  return res.json({ message: "Khôi phục đầu sách thành công.", book });
};

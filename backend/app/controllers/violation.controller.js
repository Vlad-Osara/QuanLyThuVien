const MongoDB = require("../utils/mongodb.util");
const ViolationService = require("../services/violation.service");

// Lấy vi phạm của độc giả đang đăng nhập. Được gọi từ violation.route.js.
exports.listMyViolations = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.listByReader(req.user.userId, {
    trangThai: req.query.trangThai,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

// Tạo liên kết thanh toán cho vi phạm của độc giả. Được gọi từ violation.route.js.
exports.createPayment = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.createPayosPayment(req.params.maViPham, req.user.userId);
  return res.json(result);
};

// Nhận webhook PayOS và chuyển sang service xử lý. Được gọi từ violation.route.js.
exports.payosWebhook = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.handlePayosWebhook(req.body);
  return res.json(result);
};

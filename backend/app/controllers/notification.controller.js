const MongoDB = require("../utils/mongodb.util");
const NotificationService = require("../services/notification.service");

// Lấy danh sách thông báo. Được gọi từ notification.route.js.
exports.list = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const result = await service.listByUser(req.user.userId, {
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

// Đánh dấu thông báo theo mã cho người nhận hiện tại. Được gọi từ notification.route.js.
exports.markAsRead = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const item = await service.markAsRead(req.params.maThongBao, req.user.userId);
  return res.json(item);
};

// Đánh dấu toàn bộ thông báo của người nhận là đã đọc. Được gọi từ notification.route.js.
exports.markAllAsRead = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const result = await service.markAllAsRead(req.user.userId);
  return res.json(result);
};

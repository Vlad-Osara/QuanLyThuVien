const MongoDB = require("../utils/mongodb.util");
const NotificationService = require("../services/notification.service");

exports.list = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const result = await service.listByUser(req.user.userId, {
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

exports.markAsRead = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const item = await service.markAsRead(req.params.maThongBao, req.user.userId);
  return res.json(item);
};

exports.markAllAsRead = async (req, res) => {
  const service = new NotificationService(MongoDB.client);
  const result = await service.markAllAsRead(req.user.userId);
  return res.json(result);
};

const MongoDB = require("../utils/mongodb.util");
const ViolationService = require("../services/violation.service");

exports.listMyViolations = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.listByReader(req.user.userId, {
    trangThai: req.query.trangThai,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

exports.createPayment = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.createPayosPayment(req.params.maViPham, req.user.userId);
  return res.json(result);
};

exports.payosWebhook = async (req, res) => {
  const service = new ViolationService(MongoDB.client);
  const result = await service.handlePayosWebhook(req.body);
  return res.json(result);
};

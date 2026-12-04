const MongoDB = require("../utils/mongodb.util");
const PublisherService = require("../services/publisher.service");
const { ROLES } = require("../utils/constants");

exports.list = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const isStaffOrAdmin = req.user && [ROLES.STAFF, ROLES.ADMIN].includes(req.user.role);
  const wantDeleted = isStaffOrAdmin && req.query.deleted === "true";
  const items = await service.list({ q: req.query.q, deleted: wantDeleted });
  return res.json(items);
};

exports.create = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.create(req.body, req.user.userId);
  return res.status(201).json(doc);
};

exports.update = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.update(req.params.maNXB, req.body, req.user.userId);
  return res.json(doc);
};

exports.softDelete = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const result = await service.softDelete(req.params.maNXB, req.user.userId);
  return res.json(result);
};

exports.restore = async (req, res) => {
  const service = new PublisherService(MongoDB.client);
  const doc = await service.restore(req.params.maNXB, req.user.userId);
  return res.json({ message: "Khôi phục nhà xuất bản thành công.", publisher: doc });
};

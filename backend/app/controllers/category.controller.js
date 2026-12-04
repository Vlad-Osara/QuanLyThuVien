const MongoDB = require("../utils/mongodb.util");
const CategoryService = require("../services/category.service");

exports.list = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const items = await service.list({ q: req.query.q });
  return res.json(items);
};

exports.create = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const doc = await service.create(req.body, req.user.userId);
  return res.status(201).json(doc);
};

exports.update = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const doc = await service.update(req.params.maTheLoai, req.body, req.user.userId);
  return res.json(doc);
};

exports.remove = async (req, res) => {
  const service = new CategoryService(MongoDB.client);
  const result = await service.remove(req.params.maTheLoai, req.user.userId);
  return res.json(result);
};

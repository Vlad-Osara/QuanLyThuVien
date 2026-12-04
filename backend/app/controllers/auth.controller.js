const MongoDB = require("../utils/mongodb.util");
const { AuthService } = require("../services/auth.service");
const { extractBearerToken } = require("../middlewares/auth.middleware");

exports.registerReader = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const user = await service.registerReader(req.body);
  return res.status(201).json({ message: "Đăng ký tài khoản thành công.", user });
};

exports.loginReader = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginReader(req.body);
  return res.json(result);
};

exports.loginReaderWithGoogle = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginReaderWithGoogle(req.body);
  return res.json(result);
};

exports.loginStaff = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.loginStaff(req.body);
  return res.json(result);
};

exports.logout = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const token = extractBearerToken(req);
  const result = await service.logout(token);
  return res.json(result);
};

exports.requestPasswordReset = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.requestPasswordReset(req.body);
  return res.json(result);
};

exports.confirmPasswordReset = async (req, res) => {
  const service = new AuthService(MongoDB.client);
  const result = await service.confirmPasswordReset(req.body);
  return res.json(result);
};

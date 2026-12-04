const MongoDB = require("../utils/mongodb.util");
const StaffApplicationService = require("../services/staff-application.service");

exports.submit = async (req, res) => {
  const service = new StaffApplicationService(MongoDB.client);
  const application = await service.submit(req.body);
  return res.status(201).json({
    message: "Gửi hồ sơ đăng ký nhân viên thành công. Vui lòng lưu lại mã hồ sơ để tra cứu.",
    application,
  });
};

exports.lookup = async (req, res) => {
  const service = new StaffApplicationService(MongoDB.client);
  const result = await service.lookup(req.body);
  return res.json(result);
};

exports.listAll = async (req, res) => {
  const service = new StaffApplicationService(MongoDB.client);
  const items = await service.listAll({ trangThai: req.query.trangThai });
  return res.json(items);
};

exports.approve = async (req, res) => {
  const service = new StaffApplicationService(MongoDB.client);
  const application = await service.approve(req.params.maHoSo, req.user.userId);
  return res.json({ message: "Đã duyệt hồ sơ và tạo tài khoản thủ thư.", application });
};

exports.reject = async (req, res) => {
  const service = new StaffApplicationService(MongoDB.client);
  const application = await service.reject(req.params.maHoSo, req.user.userId, req.body);
  return res.json({ message: "Đã từ chối hồ sơ ứng tuyển.", application });
};

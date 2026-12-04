const MongoDB = require("../utils/mongodb.util");
const BorrowService = require("../services/borrow.service");

exports.createBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.createBorrow(req.user.userId, req.body);
  return res.status(201).json({ message: "Gửi yêu cầu mượn sách thành công.", borrow });
};

exports.listMyBorrows = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.listByReader(req.user.userId, {
    group: req.query.group,
    trangThai: req.query.trangThai,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

exports.cancelMyBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.cancelByReader(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Đã hủy phiếu mượn thành công.", borrow });
};

exports.extendMyBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.extendByReader(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Gia hạn mượn sách thêm 7 ngày thành công.", borrow });
};

exports.listAllForStaff = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.listAllForStaff({
    status: req.query.status,
    q: req.query.q,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

exports.approve = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.approve(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Duyệt phiếu mượn thành công.", borrow });
};

exports.reject = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.reject(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Đã từ chối yêu cầu mượn sách.", borrow });
};

exports.deliver = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.deliver(req.params.maPhieuMuon, req.user.userId);
  return res.json(result);
};

exports.confirmReturn = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.confirmReturn(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Xác nhận trả sách thành công.", ...result });
};

exports.reportLossOrDamage = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.reportLossOrDamage(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Đã xử lý mất/hư hao sách và ghi nhận vi phạm.", ...result });
};

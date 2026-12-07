const MongoDB = require("../utils/mongodb.util");
const BorrowService = require("../services/borrow.service");

// Tạo yêu cầu mượn sách của độc giả. Được gọi từ borrow.route.js.
exports.createBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.createBorrow(req.user.userId, req.body);
  return res.status(201).json({ message: "Gửi yêu cầu mượn sách thành công.", borrow });
};

// Lấy danh sách phiếu mượn của độc giả đang đăng nhập. Được gọi từ borrow.route.js.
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

// Hủy yêu cầu mượn của độc giả theo mã phiếu. Được gọi từ borrow.route.js.
exports.cancelMyBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.cancelByReader(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Đã hủy phiếu mượn thành công.", borrow });
};

// Gia hạn phiếu mượn của độc giả đang đăng nhập. Được gọi từ borrow.route.js.
exports.extendMyBorrow = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.extendByReader(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Gia hạn mượn sách thêm 7 ngày thành công.", borrow });
};

// Lấy phiếu mượn cho nhân viên theo trạng thái, từ khóa và trang. Được gọi từ borrow.route.js.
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

// Duyệt phiếu mượn và chuyển sang bước xử lý tiếp theo. Được gọi từ borrow.route.js.
exports.approve = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.approve(req.params.maPhieuMuon, req.user.userId);
  return res.json({ message: "Duyệt phiếu mượn thành công.", borrow });
};

// Từ chối phiếu mượn và ghi lý do đi kèm. Được gọi từ borrow.route.js.
exports.reject = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const borrow = await service.reject(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Đã từ chối yêu cầu mượn sách.", borrow });
};

// Xác nhận giao sách để bắt đầu thời hạn mượn. Được gọi từ borrow.route.js.
exports.deliver = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.deliver(req.params.maPhieuMuon, req.user.userId);
  return res.json(result);
};

// Xác nhận trả sách và xử lý quá hạn nếu có. Được gọi từ borrow.route.js.
exports.confirmReturn = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.confirmReturn(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Xác nhận trả sách thành công.", ...result });
};

// Ghi nhận mất hoặc hỏng theo mức độ do nhân viên nhập. Được gọi từ borrow.route.js.
exports.reportLossOrDamage = async (req, res) => {
  const service = new BorrowService(MongoDB.client);
  const result = await service.reportLossOrDamage(req.params.maPhieuMuon, req.user.userId, req.body);
  return res.json({ message: "Đã xử lý mất/hư hao sách và ghi nhận vi phạm.", ...result });
};

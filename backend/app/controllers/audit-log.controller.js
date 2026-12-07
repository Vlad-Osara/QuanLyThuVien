const MongoDB = require("../utils/mongodb.util");
const AuditLogService = require("../services/audit-log.service");
const ApiError = require("../api-error");

// Lấy danh sách nhật ký kiểm toán. Được gọi từ audit-log.route.js.
exports.list = async (req, res) => {
  const { fromDate, toDate } = req.query;
  if (fromDate && toDate && new Date(fromDate) > new Date(toDate)) {
    throw new ApiError(400, "Khoảng thời gian không hợp lệ: Từ ngày phải trước Đến ngày.");
  }

  const service = new AuditLogService(MongoDB.client);
  const result = await service.query({
    maSach: req.query.maSach,
    maDocGia: req.query.maDocGia,
    maNV: req.query.maNV,
    maPhieuMuon: req.query.maPhieuMuon,
    maViPham: req.query.maViPham,
    loaiNhatKy: req.query.loaiNhatKy,
    hanhDong: req.query.hanhDong,
    fromDate,
    toDate,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

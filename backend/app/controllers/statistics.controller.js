const MongoDB = require("../utils/mongodb.util");
const StatisticsService = require("../services/statistics.service");

// Lấy số liệu tổng quan theo loại thống kê và khoảng thời gian. Được gọi từ statistics.route.js.
exports.getOverview = async (req, res) => {
  const service = new StatisticsService(MongoDB.client);
  const data = await service.getOverview({
    type: req.query.type,
    unit: req.query.unit,
    fromDate: req.query.fromDate,
    toDate: req.query.toDate,
  });
  return res.json(data);
};

// Xuất số liệu theo bộ lọc hiện hành thành tệp Excel. Được gọi từ statistics.route.js.
exports.exportExcel = async (req, res) => {
  const service = new StatisticsService(MongoDB.client);
  const buffer = await service.exportExcel({
    type: req.query.type,
    unit: req.query.unit,
    fromDate: req.query.fromDate,
    toDate: req.query.toDate,
  });

  const filename = `BaoCaoThongKe_${req.query.type || "borrows"}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.send(Buffer.from(buffer));
};

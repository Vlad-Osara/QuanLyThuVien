const ExcelJS = require("exceljs");
const ApiError = require("../api-error");
const { COLLECTIONS, BORROW_STATUS, PAYMENT_STATUS } = require("../utils/constants");

// Chọn định dạng nhóm ngày theo đơn vị thống kê.
function getDateFormatForUnit(unit) {
  switch (unit) {
    case "hour":
      return "%Y-%m-%d %H:00";
    case "day":
      return "%Y-%m-%d";
    case "week":
      return "%G-W%V";
    case "year":
      return "%Y";
    case "month":
    default:
      return "%Y-%m";
  }
}

// Tập trung xử lý nghiệp vụ và dữ liệu về thống kê. Được dùng bởi statistics.controller.js.
class StatisticsService {
  // Giữ các collection và phụ thuộc phục vụ thống kê.
  constructor(client) {
    this.db = client.db();
    this.borrowCol = this.db.collection(COLLECTIONS.THEODOIMUONSACH);
    this.violationCol = this.db.collection(COLLECTIONS.VIPHAM);
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
  }

  // Chuẩn hóa hai mốc trước khi truy vấn thống kê.
  resolveDateRange(fromDate, toDate) {
    const now = new Date();
    const start = fromDate
      ? new Date(fromDate)
      : new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = toDate ? new Date(toDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      throw new ApiError(400, "Khoảng thời gian thống kê không hợp lệ (ngày bắt đầu phải trước ngày kết thúc).");
    }
    if (toDate) end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  // Lấy số liệu tổng quan theo loại thống kê và khoảng thời gian. Được gọi từ statistics.controller.js.
  async getOverview({ type = "borrows", unit = "day", fromDate = "", toDate = "" } = {}) {
    const { start, end } = this.resolveDateRange(fromDate, toDate);
    const dateFormat = getDateFormatForUnit(unit);

    const [borrowStats, violationStats, lossDamageStats, timeSeries] = await Promise.all([
      this.borrowCol
        .aggregate([
          { $match: { CreatedAt: { $gte: start, $lte: end } } },
          {
            $group: {
              _id: "$TrangThai",
              count: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      this.violationCol
        .aggregate([
          { $match: { NgayViPham: { $gte: start, $lte: end } } },
          {
            $group: {
              _id: "$TrangThaiThanhToan",
              count: { $sum: 1 },
              totalMoney: { $sum: "$SoTien" },
            },
          },
        ])
        .toArray(),
      this.borrowCol
        .aggregate([
          {
            $match: {
              UpdatedAt: { $gte: start, $lte: end },
              TrangThai: {
                $in: [
                  BORROW_STATUS.MAT_SACH,
                  BORROW_STATUS.HU_HONG_HOAN_TOAN,
                  BORROW_STATUS.HU_HAO,
                ],
              },
            },
          },
          { $group: { _id: "$TrangThai", count: { $sum: 1 } } },
        ])
        .toArray(),
      this.buildTimeSeries({ type, dateFormat, start, end }),
    ]);

    const bMap = Object.fromEntries(borrowStats.map((x) => [x._id, x.count]));
    const vMap = Object.fromEntries(violationStats.map((x) => [x._id, x]));
    const lMap = Object.fromEntries(lossDamageStats.map((x) => [x._id, x.count]));

    const totalBorrows = Object.values(bMap).reduce((s, n) => s + n, 0);
    const totalViolations = Object.values(vMap).reduce((s, x) => s + x.count, 0);
    const totalPaidMoney = vMap[PAYMENT_STATUS.DA_THANH_TOAN]?.totalMoney || 0;
    const totalUnpaidMoney = vMap[PAYMENT_STATUS.CHUA_THANH_TOAN]?.totalMoney || 0;

    return {
      filter: { type, unit, start, end },
      summary: {
        borrows: {
          total: totalBorrows,
          choDuyet: bMap[BORROW_STATUS.CHO_DUYET] || 0,
          choNhan: bMap[BORROW_STATUS.CHO_NHAN] || 0,
          dangMuon: bMap[BORROW_STATUS.DANG_MUON] || 0,
          daTra: bMap[BORROW_STATUS.DA_TRA] || 0,
          tuChoi: bMap[BORROW_STATUS.TU_CHOI] || 0,
          daHuy: bMap[BORROW_STATUS.DA_HUY] || 0,
        },
        violations: {
          total: totalViolations,
          daThanhToan: vMap[PAYMENT_STATUS.DA_THANH_TOAN]?.count || 0,
          chuaThanhToan: vMap[PAYMENT_STATUS.CHUA_THANH_TOAN]?.count || 0,
          khongPhatSinh: vMap[PAYMENT_STATUS.KHONG_PHAT_SINH]?.count || 0,
          tongTienDaThu: totalPaidMoney,
          tongTienChuaThu: totalUnpaidMoney,
        },
        lossDamage: {
          matSach: lMap[BORROW_STATUS.MAT_SACH] || 0,
          huHongHoanToan: lMap[BORROW_STATUS.HU_HONG_HOAN_TOAN] || 0,
          huHao: lMap[BORROW_STATUS.HU_HAO] || 0,
          tongSuCo:
            (lMap[BORROW_STATUS.MAT_SACH] || 0) +
            (lMap[BORROW_STATUS.HU_HONG_HOAN_TOAN] || 0) +
            (lMap[BORROW_STATUS.HU_HAO] || 0),
        },
      },
      timeSeries,
    };
  }

  // Tổng hợp số liệu theo từng mốc để vẽ biểu đồ.
  async buildTimeSeries({ type, dateFormat, start, end }) {
    if (type === "violations") {
      return await this.violationCol
        .aggregate([
          { $match: { NgayViPham: { $gte: start, $lte: end } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: dateFormat,
                  date: "$NgayViPham",
                  timezone: "+07:00",
                },
              },
              soViPham: { $sum: 1 },
              tongTien: { $sum: "$SoTien" },
              daThanhToan: {
                $sum: {
                  $cond: [
                    { $eq: ["$TrangThaiThanhToan", PAYMENT_STATUS.DA_THANH_TOAN] },
                    "$SoTien",
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();
    }

    if (type === "lossDamage") {
      return await this.borrowCol
        .aggregate([
          {
            $match: {
              UpdatedAt: { $gte: start, $lte: end },
              TrangThai: {
                $in: [
                  BORROW_STATUS.MAT_SACH,
                  BORROW_STATUS.HU_HONG_HOAN_TOAN,
                  BORROW_STATUS.HU_HAO,
                ],
              },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: dateFormat,
                  date: "$UpdatedAt",
                  timezone: "+07:00",
                },
              },
              matSach: {
                $sum: { $cond: [{ $eq: ["$TrangThai", BORROW_STATUS.MAT_SACH] }, 1, 0] },
              },
              huHongHoanToan: {
                $sum: { $cond: [{ $eq: ["$TrangThai", BORROW_STATUS.HU_HONG_HOAN_TOAN] }, 1, 0] },
              },
              huHao: {
                $sum: { $cond: [{ $eq: ["$TrangThai", BORROW_STATUS.HU_HAO] }, 1, 0] },
              },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();
    }

    // Default: borrows
    return await this.borrowCol
      .aggregate([
        { $match: { CreatedAt: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: dateFormat,
                date: "$CreatedAt",
                timezone: "+07:00",
              },
            },
            dangKyMoi: { $sum: 1 },
            daTra: {
              $sum: { $cond: [{ $eq: ["$TrangThai", BORROW_STATUS.DA_TRA] }, 1, 0] },
            },
            dangMuon: {
              $sum: { $cond: [{ $eq: ["$TrangThai", BORROW_STATUS.DANG_MUON] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray();
  }

  // Xuất số liệu theo bộ lọc hiện hành thành tệp Excel. Được gọi từ statistics.controller.js.
  async exportExcel(params = {}) {
    const data = await this.getOverview(params);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "He thong Quan ly Thu vien";
    workbook.created = new Date();

    const summarySheet = workbook.addWorksheet("TongQuan");
    summarySheet.columns = [
      { header: "Nhóm thống kê", key: "group", width: 32 },
      { header: "Chỉ tiêu", key: "metric", width: 36 },
      { header: "Giá trị", key: "value", width: 22 },
    ];
    summarySheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    summarySheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D4ED8" },
    };

    const s = data.summary;
    const rows = [
      { group: "Mượn trả sách", metric: "Tổng lượt đăng ký", value: s.borrows.total },
      { group: "Mượn trả sách", metric: "Đang chờ duyệt", value: s.borrows.choDuyet },
      { group: "Mượn trả sách", metric: "Đang chờ nhận", value: s.borrows.choNhan },
      { group: "Mượn trả sách", metric: "Đang mượn", value: s.borrows.dangMuon },
      { group: "Mượn trả sách", metric: "Đã trả", value: s.borrows.daTra },
      { group: "Mượn trả sách", metric: "Từ chối", value: s.borrows.tuChoi },
      { group: "Mượn trả sách", metric: "Đã hủy", value: s.borrows.daHuy },
      { group: "Vi phạm & Bồi thường", metric: "Tổng số vi phạm", value: s.violations.total },
      { group: "Vi phạm & Bồi thường", metric: "Số tiền đã thanh toán (VNĐ)", value: s.violations.tongTienDaThu },
      { group: "Vi phạm & Bồi thường", metric: "Số tiền chưa thanh toán (VNĐ)", value: s.violations.tongTienChuaThu },
      { group: "Sách mất & Hư hao", metric: "Mất sách", value: s.lossDamage.matSach },
      { group: "Sách mất & Hư hao", metric: "Hư hỏng hoàn toàn", value: s.lossDamage.huHongHoanToan },
      { group: "Sách mất & Hư hao", metric: "Hư hao nhẹ", value: s.lossDamage.huHao },
    ];
    summarySheet.addRows(rows);

    const seriesSheet = workbook.addWorksheet("ChiTietTheoThoiGian");
    if (params.type === "violations") {
      seriesSheet.columns = [
        { header: "Mốc thời gian", key: "_id", width: 22 },
        { header: "Số vi phạm", key: "soViPham", width: 18 },
        { header: "Tổng tiền phạt (VNĐ)", key: "tongTien", width: 24 },
        { header: "Đã thanh toán (VNĐ)", key: "daThanhToan", width: 24 },
      ];
    } else if (params.type === "lossDamage") {
      seriesSheet.columns = [
        { header: "Mốc thời gian", key: "_id", width: 22 },
        { header: "Mất sách", key: "matSach", width: 18 },
        { header: "Hư hỏng hoàn toàn", key: "huHongHoanToan", width: 22 },
        { header: "Hư hao nhẹ", key: "huHao", width: 18 },
      ];
    } else {
      seriesSheet.columns = [
        { header: "Mốc thời gian", key: "_id", width: 22 },
        { header: "Tổng đăng ký mượn", key: "dangKyMoi", width: 22 },
        { header: "Đang mượn", key: "dangMuon", width: 18 },
        { header: "Đã trả", key: "daTra", width: 18 },
      ];
    }
    seriesSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    seriesSheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D4ED8" },
    };
    seriesSheet.addRows(data.timeSeries);

    return await workbook.xlsx.writeBuffer();
  }
}

module.exports = StatisticsService;

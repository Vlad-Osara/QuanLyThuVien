const ApiError = require("../api-error");
const config = require("../config");
const {
  COLLECTIONS,
  ACCOUNT_STATUS,
  VIOLATION_TYPES,
  PAYMENT_STATUS,
  AUDIT_CATEGORIES,
  BUSINESS_RULES,
} = require("../utils/constants");
const { generateCode, generateOrderCode } = require("../utils/code-generator.util");
const {
  createPaymentLink,
  cancelPaymentLink,
  verifyWebhookSignature,
} = require("../utils/payos.util");
const NotificationService = require("./notification.service");
const AuditLogService = require("./audit-log.service");

const VIOLATION_LABELS = {
  [VIOLATION_TYPES.CHO_QUA_HAN]: "Quá hạn chờ nhận sách (quá 7 ngày)",
  [VIOLATION_TYPES.NHAN_TRE]: "Nhận sách trễ hạn (quá 3 ngày)",
  [VIOLATION_TYPES.TRA_TRE]: "Trả sách trễ hạn",
  [VIOLATION_TYPES.MAT_SACH]: "Làm mất sách",
  [VIOLATION_TYPES.HU_HONG_HOAN_TOAN]: "Làm hư hỏng hoàn toàn sách",
  [VIOLATION_TYPES.HU_HAO]: "Làm hư hao sách",
};

// Tập trung xử lý nghiệp vụ và dữ liệu về vi phạm và thanh toán. Được dùng bởi violation.controller.js, borrow.service.js, cron.service.js.
class ViolationService {
  // Giữ các collection và phụ thuộc phục vụ vi phạm và thanh toán.
  constructor(client) {
    this.db = client.db();
    this.violationCol = this.db.collection(COLLECTIONS.VIPHAM);
    this.readerCol = this.db.collection(COLLECTIONS.DOCGIA);
    this.borrowCol = this.db.collection(COLLECTIONS.THEODOIMUONSACH);
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
    this.notifyService = new NotificationService(client);
    this.auditService = new AuditLogService(client);
  }

  // Ghi vi phạm và cập nhật hệ quả nghiệp vụ của độc giả. Được gọi từ borrow.service.js, cron.service.js.
  async recordViolation(
    {
      maDocGia,
      maPhieuMuon,
      loaiViPham,
      soNgayTre = 0,
      tiLeHuHao = 0,
      ghiChu = null,
      maNV = null,
    },
    session = null
  ) {
    const opts = session ? { session } : {};

    // Không tạo trùng VIPHAM cùng loại cho 1 phiếu
    const existing = await this.violationCol.findOne(
      { MaPhieuMuon: maPhieuMuon, LoaiViPham: loaiViPham },
      opts
    );
    if (existing) {
      return existing;
    }

    const borrow = await this.borrowCol.findOne({ MaPhieuMuon: maPhieuMuon }, opts);
    const book = borrow
      ? await this.bookCol.findOne({ MaSach: borrow.MaSach }, opts)
      : null;
    const donGia = Number(book?.DonGia || 0);

    let soTien = 0;
    if (loaiViPham === VIOLATION_TYPES.TRA_TRE) {
      soTien = Math.ceil(Math.max(0, Number(soNgayTre)) * BUSINESS_RULES.LATE_FEE_PER_DAY);
    } else if (
      loaiViPham === VIOLATION_TYPES.MAT_SACH ||
      loaiViPham === VIOLATION_TYPES.HU_HONG_HOAN_TOAN
    ) {
      soTien = Math.ceil(donGia);
    } else if (loaiViPham === VIOLATION_TYPES.HU_HAO) {
      soTien = Math.ceil((donGia * Number(tiLeHuHao)) / 100);
    }

    const trangThaiThanhToan =
      soTien > 0 ? PAYMENT_STATUS.CHUA_THANH_TOAN : PAYMENT_STATUS.KHONG_PHAT_SINH;

    const now = new Date();
    const maViPham = await generateCode(this.db, "VP-", "VIPHAM", 6, session);

    const violationDoc = {
      MaViPham: maViPham,
      LoaiViPham: loaiViPham,
      SoDiem: 1,
      SoNgayTre: loaiViPham === VIOLATION_TYPES.TRA_TRE ? Number(soNgayTre) : null,
      TiLeHuHao: loaiViPham === VIOLATION_TYPES.HU_HAO ? Number(tiLeHuHao) : null,
      SoTien: soTien,
      TrangThaiThanhToan: trangThaiThanhToan,
      NgayViPham: now,
      OrderCode: null,
      PaymentLinkId: null,
      MaGiaoDich: null,
      NgayThanhToan: null,
      GhiChu: ghiChu || null,
      CreatedAt: now,
      UpdatedAt: now,
      MaDocGia: maDocGia,
      MaPhieuMuon: maPhieuMuon,
    };

    await this.violationCol.insertOne(violationDoc, opts);

    // Cộng DiemTieuCuc và kiểm tra ngưỡng danh sách đen (> 3)
    const reader = await this.readerCol.findOne({ MaDocGia: maDocGia }, opts);
    if (reader) {
      const nextPoints = (reader.DiemTieuCuc || 0) + 1;
      const updateSet = {
        DiemTieuCuc: nextPoints,
        UpdatedAt: now,
      };
      let movedToBlacklist = false;
      if (
        nextPoints > BUSINESS_RULES.BLACKLIST_THRESHOLD &&
        reader.TrangThai === ACCOUNT_STATUS.HOAT_DONG
      ) {
        updateSet.TrangThai = ACCOUNT_STATUS.DANH_SACH_DEN;
        movedToBlacklist = true;
      }

      await this.readerCol.updateOne({ MaDocGia: maDocGia }, { $set: updateSet }, opts);

      const label = VIOLATION_LABELS[loaiViPham] || loaiViPham;
      const feeMsg =
        soTien > 0
          ? ` Số tiền phải nộp: ${soTien.toLocaleString("vi-VN")} VNĐ. Vui lòng kiểm tra và thanh toán tại mục "Vi phạm của tôi".`
          : "";
      const blacklistMsg = movedToBlacklist
        ? " Điểm tiêu cực đã vượt quá 3 nên tài khoản bị đưa vào Danh sách đen (tạm khóa quyền mượn sách mới)."
        : "";

      await this.notifyService.create(
        {
          maNguoiNhan: maDocGia,
          tieuDe: `Ghi nhận vi phạm: ${label}`,
          noiDung: `Phiếu mượn ${maPhieuMuon}${book ? ` (${book.TenSach})` : ""} phát sinh vi phạm "${label}". Điểm tiêu cực hiện tại: ${nextPoints}/3.${feeMsg}${blacklistMsg}`,
          maThamChieu: maViPham,
        },
        session
      );

      await this.auditService.log(
        {
          hanhDong: "Ghi nhận vi phạm",
          chiTiet: `Ghi nhận vi phạm ${maViPham} (${loaiViPham}) cho độc giả ${maDocGia}, tiền phải nộp ${soTien} VNĐ, điểm tiêu cực ${nextPoints}.${movedToBlacklist ? " Đưa vào danh sách đen." : ""}`,
          loaiNhatKy: AUDIT_CATEGORIES.VI_PHAM,
          lyDo: ghiChu || label,
          maNV: maNV || null,
          maDocGia,
          maSach: borrow?.MaSach || null,
          maPhieuMuon,
          maViPham,
        },
        session
      );
    }

    return violationDoc;
  }

  // Lấy dữ liệu theo mã độc giả cho vi phạm và phân trang kết quả. Được gọi từ violation.controller.js.
  async listByReader(maDocGia, { trangThai = "", page = 1, limit = 15 } = {}) {
    const query = { MaDocGia: maDocGia };
    if (trangThai) {
      query.TrangThaiThanhToan = trangThai;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (pageNum - 1) * pageSize;

    const [items, total, unpaidAgg, reader] = await Promise.all([
      this.violationCol
        .find(query)
        .sort({ NgayViPham: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.violationCol.countDocuments(query),
      this.violationCol
        .aggregate([
          {
            $match: {
              MaDocGia: maDocGia,
              TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN,
            },
          },
          { $group: { _id: null, totalAmount: { $sum: "$SoTien" } } },
        ])
        .toArray(),
      this.readerCol.findOne(
        { MaDocGia: maDocGia },
        { projection: { DiemTieuCuc: 1, TrangThai: 1 } }
      ),
    ]);

    const borrowIds = [...new Set(items.map((v) => v.MaPhieuMuon).filter(Boolean))];
    const borrows = borrowIds.length
      ? await this.borrowCol
          .find({ MaPhieuMuon: { $in: borrowIds } })
          .toArray()
      : [];
    const sachIds = [...new Set(borrows.map((b) => b.MaSach).filter(Boolean))];
    const books = sachIds.length
      ? await this.bookCol
          .find({ MaSach: { $in: sachIds } }, { projection: { MaSach: 1, TenSach: 1 } })
          .toArray()
      : [];

    const bookMap = Object.fromEntries(books.map((b) => [b.MaSach, b.TenSach]));
    const borrowMap = Object.fromEntries(borrows.map((b) => [b.MaPhieuMuon, b]));

    const enriched = items.map((v) => {
      const b = borrowMap[v.MaPhieuMuon];
      return {
        ...v,
        MaSach: b?.MaSach || null,
        TenSach: b?.MaSach ? bookMap[b.MaSach] || null : null,
      };
    });

    return {
      items: enriched,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      summary: {
        tongTienChuaThanhToan: unpaidAgg[0]?.totalAmount || 0,
        diemTieuCuc: reader?.DiemTieuCuc || 0,
        trangThaiTaiKhoan: reader?.TrangThai || ACCOUNT_STATUS.HOAT_DONG,
      },
    };
  }

  // Tạo liên kết PayOS cho vi phạm còn phải thanh toán. Được gọi từ violation.controller.js.
  async createPayosPayment(maViPham, maDocGia) {
    const violation = await this.violationCol.findOne({
      MaViPham: maViPham,
      MaDocGia: maDocGia,
    });
    if (!violation) {
      throw new ApiError(404, "Không tìm thấy bản ghi vi phạm.");
    }
    if (violation.TrangThaiThanhToan !== PAYMENT_STATUS.CHUA_THANH_TOAN || violation.SoTien <= 0) {
      throw new ApiError(400, "Khoản vi phạm này không cần thanh toán hoặc đã được thanh toán.");
    }

    // Bảng 21 - nhánh 4b: nếu đã có liên kết chưa hoàn tất -> hủy liên kết cũ rồi tạo mới
    if (violation.OrderCode) {
      await cancelPaymentLink(violation.OrderCode);
    }

    const orderCode = await generateOrderCode(this.db);
    const returnUrl = `${config.app.readerUrl}/violations?payment=success&maViPham=${encodeURIComponent(maViPham)}`;
    const cancelUrl = `${config.app.readerUrl}/violations?payment=cancelled&maViPham=${encodeURIComponent(maViPham)}`;

    const linkData = await createPaymentLink({
      orderCode,
      amount: violation.SoTien,
      description: `Nop phat ${maViPham}`,
      returnUrl,
      cancelUrl,
    });

    await this.violationCol.updateOne(
      { MaViPham: maViPham },
      {
        $set: {
          OrderCode: linkData.orderCode,
          PaymentLinkId: linkData.paymentLinkId,
          UpdatedAt: new Date(),
        },
      }
    );

    return {
      maViPham,
      ...linkData,
    };
  }

  // Xác minh webhook và xử lý trạng thái thanh toán. Được gọi từ violation.controller.js.
  async handlePayosWebhook(webhookBody) {
    const validSig = verifyWebhookSignature(webhookBody);
    if (!validSig) {
      console.warn("[PAYOS WEBHOOK] Chữ ký webhook không hợp lệ.");
      throw new ApiError(400, "Chữ ký webhook không hợp lệ.");
    }

    const data = webhookBody.data;
    const isSuccess = webhookBody.code === "00" || data.code === "00" || webhookBody.success === true;
    if (!isSuccess) {
      return { ok: true, ignored: true, reason: "Giao dịch chưa thành công." };
    }

    const orderCode = Number(data.orderCode);
    const paidAmount = Number(data.amount);
    const violation = await this.violationCol.findOne({ OrderCode: orderCode });

    if (!violation) {
      console.warn(`[PAYOS WEBHOOK] Không tìm thấy VIPHAM với OrderCode=${orderCode}`);
      return { ok: true, ignored: true, reason: "OrderCode không tồn tại." };
    }

    if (violation.TrangThaiThanhToan === PAYMENT_STATUS.DA_THANH_TOAN) {
      // Idempotent khi PayOS gửi lặp webhook
      return { ok: true, idempotent: true };
    }

    if (Number(violation.SoTien) !== paidAmount) {
      console.warn(
        `[PAYOS WEBHOOK] Số tiền không khớp cho ${violation.MaViPham}: expected=${violation.SoTien}, got=${paidAmount}`
      );
      return { ok: true, ignored: true, reason: "Số tiền không khớp." };
    }

    const now = new Date();
    const maGiaoDich = data.reference || data.paymentLinkId || String(orderCode);

    await this.violationCol.updateOne(
      { MaViPham: violation.MaViPham, TrangThaiThanhToan: PAYMENT_STATUS.CHUA_THANH_TOAN },
      {
        $set: {
          TrangThaiThanhToan: PAYMENT_STATUS.DA_THANH_TOAN,
          NgayThanhToan: now,
          MaGiaoDich: maGiaoDich,
          UpdatedAt: now,
        },
      }
    );

    await this.notifyService.create({
      maNguoiNhan: violation.MaDocGia,
      tieuDe: "Thanh toán vi phạm thành công",
      noiDung: `Khoản vi phạm ${violation.MaViPham} với số tiền ${violation.SoTien.toLocaleString("vi-VN")} VNĐ đã được thanh toán qua PayOS (Mã GD: ${maGiaoDich}).`,
      maThamChieu: violation.MaViPham,
    });

    await this.auditService.log({
      hanhDong: "Thanh toán vi phạm PayOS",
      chiTiet: `Độc giả ${violation.MaDocGia} đã thanh toán ${violation.SoTien} VNĐ cho ${violation.MaViPham} (OrderCode: ${orderCode}, Mã GD: ${maGiaoDich}).`,
      loaiNhatKy: AUDIT_CATEGORIES.THANH_TOAN,
      maDocGia: violation.MaDocGia,
      maPhieuMuon: violation.MaPhieuMuon,
      maViPham: violation.MaViPham,
    });

    return { ok: true, maViPham: violation.MaViPham };
  }
}

module.exports = ViolationService;

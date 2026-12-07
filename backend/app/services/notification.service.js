const { COLLECTIONS } = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");
const ApiError = require("../api-error");

// Tập trung xử lý nghiệp vụ và dữ liệu về thông báo. Được dùng bởi notification.controller.js, borrow.service.js, staff-application.service.js, user-admin.service.js, violation.service.js.
class NotificationService {
  // Giữ các collection và phụ thuộc phục vụ thông báo.
  constructor(client) {
    this.db = client.db();
    this.collection = this.db.collection(COLLECTIONS.THONGBAO);
  }

  // Tạo thông báo từ dữ liệu đầu vào. Được gọi từ borrow.service.js, staff-application.service.js, user-admin.service.js, violation.service.js.
  async create({ maNguoiNhan, tieuDe, noiDung, maThamChieu = null }, session = null) {
    const maThongBao = await generateCode(this.db, "TB-", "THONGBAO", 8, session);
    const doc = {
      MaThongBao: maThongBao,
      TieuDe: tieuDe,
      NoiDung: noiDung,
      DaDoc: false,
      ThoiGian: new Date(),
      MaNguoiNhan: maNguoiNhan,
      MaThamChieu: maThamChieu || null,
    };
    const options = session ? { session } : {};
    await this.collection.insertOne(doc, options);
    return doc;
  }

  // Tạo thông báo cho nhiều người nhận. Được gọi từ borrow.service.js, staff-application.service.js.
  async notifyMany(recipientIds, { tieuDe, noiDung, maThamChieu = null }, session = null) {
    const uniqueIds = [...new Set((recipientIds || []).filter(Boolean))];
    const created = [];
    for (const id of uniqueIds) {
      created.push(
        await this.create({ maNguoiNhan: id, tieuDe, noiDung, maThamChieu }, session)
      );
    }
    return created;
  }

  // Kiểm tra còn bản ghi mà thông báo tham chiếu hay không.
  async checkReferenceExists(maThamChieu) {
    if (!maThamChieu) return false;
    if (maThamChieu.startsWith("PM-")) {
      const found = await this.db
        .collection(COLLECTIONS.THEODOIMUONSACH)
        .findOne({ MaPhieuMuon: maThamChieu }, { projection: { _id: 1 } });
      return Boolean(found);
    }
    if (maThamChieu.startsWith("SACH-")) {
      const found = await this.db
        .collection(COLLECTIONS.SACH)
        .findOne({ MaSach: maThamChieu, Deleted: { $ne: true } }, { projection: { _id: 1 } });
      return Boolean(found);
    }
    if (maThamChieu.startsWith("VP-")) {
      const found = await this.db
        .collection(COLLECTIONS.VIPHAM)
        .findOne({ MaViPham: maThamChieu }, { projection: { _id: 1 } });
      return Boolean(found);
    }
    if (maThamChieu.startsWith("HS-")) {
      const found = await this.db
        .collection(COLLECTIONS.YEUCAUNHANVIEN)
        .findOne({ MaHoSo: maThamChieu }, { projection: { _id: 1 } });
      return Boolean(found);
    }
    return false;
  }

  // Lấy danh sách theo người nhận cho thông báo. Được gọi từ notification.controller.js.
  async listByUser(maNguoiNhan, { page = 1, limit = 15 } = {}) {
    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (pageNum - 1) * pageSize;

    const filter = { MaNguoiNhan: maNguoiNhan };
    const [items, total, unreadCount] = await Promise.all([
      this.collection
        .find(filter)
        .sort({ ThoiGian: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.collection.countDocuments(filter),
      this.collection.countDocuments({ MaNguoiNhan: maNguoiNhan, DaDoc: false }),
    ]);

    const enriched = await Promise.all(
      items.map(async (item) => ({
        ...item,
        ThamChieuTonTai: await this.checkReferenceExists(item.MaThamChieu),
      }))
    );

    return {
      items: enriched,
      total,
      unreadCount,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  // Đánh dấu thông báo theo mã cho người nhận hiện tại. Được gọi từ notification.controller.js.
  async markAsRead(maThongBao, maNguoiNhan) {
    const updated = await this.collection.findOneAndUpdate(
      { MaThongBao: maThongBao, MaNguoiNhan: maNguoiNhan },
      { $set: { DaDoc: true } },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new ApiError(404, "Không tìm thấy thông báo.");
    }
    return {
      ...updated,
      ThamChieuTonTai: await this.checkReferenceExists(updated.MaThamChieu),
    };
  }

  // Đánh dấu toàn bộ thông báo của người nhận là đã đọc. Được gọi từ notification.controller.js.
  async markAllAsRead(maNguoiNhan) {
    const res = await this.collection.updateMany(
      { MaNguoiNhan: maNguoiNhan, DaDoc: false },
      { $set: { DaDoc: true } }
    );
    return { modifiedCount: res.modifiedCount };
  }
}

module.exports = NotificationService;

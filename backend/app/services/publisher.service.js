const ApiError = require("../api-error");
const { COLLECTIONS, AUDIT_CATEGORIES } = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");
const AuditLogService = require("./audit-log.service");

// Tập trung xử lý nghiệp vụ và dữ liệu về nhà xuất bản. Được dùng bởi publisher.controller.js.
class PublisherService {
  // Giữ các collection và phụ thuộc phục vụ nhà xuất bản.
  constructor(client) {
    this.db = client.db();
    this.pubCol = this.db.collection(COLLECTIONS.NHAXUATBAN);
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
    this.auditService = new AuditLogService(client);
  }

  // Lấy danh sách nhà xuất bản. Được gọi từ publisher.controller.js.
  async list({ q = "", deleted = false } = {}) {
    const query = { Deleted: deleted ? true : { $ne: true } };
    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: "i" };
      query.$or = [{ TenNXB: regex }, { MaNXB: regex }, { DiaChi: regex }];
    }

    const [items, bookCounts] = await Promise.all([
      this.pubCol.find(query).sort({ CreatedAt: -1, _id: -1 }).toArray(),
      this.bookCol
        .aggregate([
          { $match: { Deleted: { $ne: true } } },
          { $group: { _id: "$MaNXB", count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const countMap = Object.fromEntries(bookCounts.map((c) => [c._id, c.count]));
    return items.map((p) => ({
      ...p,
      SoDauSach: countMap[p.MaNXB] || 0,
    }));
  }

  // Tạo nhà xuất bản từ dữ liệu đầu vào. Được gọi từ publisher.controller.js.
  async create(payload, maNV) {
    const tenNXB = (payload.TenNXB || "").trim();
    const diaChi = (payload.DiaChi || "").trim();

    if (!tenNXB || tenNXB.length > 150) {
      throw new ApiError(400, "Tên nhà xuất bản không được để trống và tối đa 150 ký tự.");
    }
    if (diaChi.length > 255) {
      throw new ApiError(400, "Địa chỉ tối đa 255 ký tự.");
    }

    const dup = await this.pubCol.findOne({
      TenNXB: { $regex: `^${tenNXB.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      Deleted: { $ne: true },
    });
    if (dup) {
      throw new ApiError(409, "Tên nhà xuất bản đã tồn tại.");
    }

    const now = new Date();
    const maNXB = await generateCode(this.db, "NXB-", "NHAXUATBAN", 4);
    const doc = {
      MaNXB: maNXB,
      TenNXB: tenNXB,
      DiaChi: diaChi,
      CreatedAt: now,
      UpdatedAt: now,
      Deleted: false,
      DeletedAt: null,
      DeletedBy: null,
    };

    await this.pubCol.insertOne(doc);
    await this.auditService.log({
      hanhDong: "Thêm nhà xuất bản",
      chiTiet: `Nhân viên ${maNV} thêm nhà xuất bản ${maNXB} - "${tenNXB}".`,
      loaiNhatKy: AUDIT_CATEGORIES.NXB,
      maNV,
    });

    return { ...doc, SoDauSach: 0 };
  }

  // Cập nhật nhà xuất bản theo dữ liệu được gửi. Được gọi từ publisher.controller.js.
  async update(maNXB, payload, maNV) {
    const existing = await this.pubCol.findOne({ MaNXB: maNXB, Deleted: { $ne: true } });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
    }

    const tenNXB = payload.TenNXB !== undefined ? String(payload.TenNXB).trim() : existing.TenNXB;
    const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : existing.DiaChi;

    if (!tenNXB || tenNXB.length > 150) {
      throw new ApiError(400, "Tên nhà xuất bản không được để trống và tối đa 150 ký tự.");
    }
    if (diaChi.length > 255) {
      throw new ApiError(400, "Địa chỉ tối đa 255 ký tự.");
    }

    const dup = await this.pubCol.findOne({
      MaNXB: { $ne: maNXB },
      TenNXB: { $regex: `^${tenNXB.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      Deleted: { $ne: true },
    });
    if (dup) {
      throw new ApiError(409, "Tên nhà xuất bản đã tồn tại.");
    }

    const updated = await this.pubCol.findOneAndUpdate(
      { MaNXB: maNXB },
      { $set: { TenNXB: tenNXB, DiaChi: diaChi, UpdatedAt: new Date() } },
      { returnDocument: "after" }
    );

    await this.auditService.log({
      hanhDong: "Cập nhật nhà xuất bản",
      chiTiet: `Nhân viên ${maNV} cập nhật nhà xuất bản ${maNXB} - "${tenNXB}".`,
      loaiNhatKy: AUDIT_CATEGORIES.NXB,
      maNV,
    });

    return updated;
  }

  // Đánh dấu xóa mềm nhà xuất bản. Được gọi từ publisher.controller.js.
  async softDelete(maNXB, maNV) {
    const existing = await this.pubCol.findOne({ MaNXB: maNXB, Deleted: { $ne: true } });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
    }

    const activeBooks = await this.bookCol.countDocuments({
      MaNXB: maNXB,
      Deleted: { $ne: true },
    });
    if (activeBooks > 0) {
      throw new ApiError(
        409,
        `Không thể xóa vì vẫn còn ${activeBooks} đầu sách đang tham chiếu nhà xuất bản này.`
      );
    }

    const now = new Date();
    await this.pubCol.updateOne(
      { MaNXB: maNXB },
      { $set: { Deleted: true, DeletedAt: now, DeletedBy: maNV, UpdatedAt: now } }
    );

    await this.auditService.log({
      hanhDong: "Xóa mềm nhà xuất bản",
      chiTiet: `Nhân viên ${maNV} đã xóa mềm nhà xuất bản ${maNXB} - "${existing.TenNXB}".`,
      loaiNhatKy: AUDIT_CATEGORIES.NXB,
      maNV,
    });

    return { message: "Đã xóa mềm nhà xuất bản (lưu 30 ngày)." };
  }

  // Khôi phục nhà xuất bản đã xóa mềm. Được gọi từ publisher.controller.js.
  async restore(maNXB, maNV) {
    const existing = await this.pubCol.findOne({ MaNXB: maNXB, Deleted: true });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy nhà xuất bản đã xóa mềm.");
    }

    const updated = await this.pubCol.findOneAndUpdate(
      { MaNXB: maNXB },
      {
        $set: {
          Deleted: false,
          DeletedAt: null,
          DeletedBy: null,
          UpdatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    await this.auditService.log({
      hanhDong: "Khôi phục nhà xuất bản",
      chiTiet: `Nhân viên ${maNV} đã khôi phục nhà xuất bản ${maNXB} - "${existing.TenNXB}".`,
      loaiNhatKy: AUDIT_CATEGORIES.NXB,
      maNV,
    });

    return updated;
  }
}

module.exports = PublisherService;

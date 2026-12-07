const ApiError = require("../api-error");
const { COLLECTIONS, AUDIT_CATEGORIES } = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");
const AuditLogService = require("./audit-log.service");

// Tập trung xử lý nghiệp vụ và dữ liệu về thể loại. Được dùng bởi category.controller.js.
class CategoryService {
  // Giữ các collection và phụ thuộc phục vụ thể loại.
  constructor(client) {
    this.db = client.db();
    this.catCol = this.db.collection(COLLECTIONS.THELOAI);
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
    this.auditService = new AuditLogService(client);
  }

  // Lấy danh sách thể loại. Được gọi từ category.controller.js.
  async list({ q = "" } = {}) {
    const query = {};
    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: "i" };
      query.$or = [{ TenTheLoai: regex }, { MaTheLoai: regex }];
    }

    const [items, bookCounts] = await Promise.all([
      this.catCol.find(query).sort({ CreatedAt: -1, _id: -1 }).toArray(),
      this.bookCol
        .aggregate([
          { $match: { Deleted: { $ne: true } } },
          { $group: { _id: "$MaTheLoai", count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const countMap = Object.fromEntries(bookCounts.map((c) => [c._id, c.count]));
    return items.map((c) => ({
      ...c,
      SoDauSach: countMap[c.MaTheLoai] || 0,
    }));
  }

  // Tạo thể loại từ dữ liệu đầu vào. Được gọi từ category.controller.js.
  async create(payload, maNV) {
    const tenTheLoai = (payload.TenTheLoai || "").trim();
    const moTa = (payload.MoTa || "").trim();

    if (!tenTheLoai || tenTheLoai.length > 100) {
      throw new ApiError(400, "Tên thể loại không được để trống và tối đa 100 ký tự.");
    }
    if (moTa.length > 255) {
      throw new ApiError(400, "Mô tả thể loại tối đa 255 ký tự.");
    }

    const dup = await this.catCol.findOne({
      TenTheLoai: {
        $regex: `^${tenTheLoai.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });
    if (dup) {
      throw new ApiError(409, "Tên thể loại đã tồn tại.");
    }

    const maTheLoai = await generateCode(this.db, "TL", "THELOAI", 3);
    const doc = {
      MaTheLoai: maTheLoai,
      TenTheLoai: tenTheLoai,
      MoTa: moTa,
      CreatedAt: new Date(),
    };

    await this.catCol.insertOne(doc);
    await this.auditService.log({
      hanhDong: "Thêm thể loại",
      chiTiet: `Nhân viên ${maNV} thêm thể loại ${maTheLoai} - "${tenTheLoai}".`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_THE_LOAI,
      maNV,
    });

    return { ...doc, SoDauSach: 0 };
  }

  // Cập nhật thể loại theo dữ liệu được gửi. Được gọi từ category.controller.js.
  async update(maTheLoai, payload, maNV) {
    const existing = await this.catCol.findOne({ MaTheLoai: maTheLoai });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy thể loại.");
    }

    const tenTheLoai =
      payload.TenTheLoai !== undefined ? String(payload.TenTheLoai).trim() : existing.TenTheLoai;
    const moTa = payload.MoTa !== undefined ? String(payload.MoTa).trim() : existing.MoTa;

    if (!tenTheLoai || tenTheLoai.length > 100) {
      throw new ApiError(400, "Tên thể loại không được để trống và tối đa 100 ký tự.");
    }
    if (moTa.length > 255) {
      throw new ApiError(400, "Mô tả thể loại tối đa 255 ký tự.");
    }

    const dup = await this.catCol.findOne({
      MaTheLoai: { $ne: maTheLoai },
      TenTheLoai: {
        $regex: `^${tenTheLoai.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });
    if (dup) {
      throw new ApiError(409, "Tên thể loại đã tồn tại.");
    }

    const updated = await this.catCol.findOneAndUpdate(
      { MaTheLoai: maTheLoai },
      { $set: { TenTheLoai: tenTheLoai, MoTa: moTa } },
      { returnDocument: "after" }
    );

    await this.auditService.log({
      hanhDong: "Cập nhật thể loại",
      chiTiet: `Nhân viên ${maNV} cập nhật thể loại ${maTheLoai} - "${tenTheLoai}".`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_THE_LOAI,
      maNV,
    });

    return updated;
  }

  // Xóa thể loại. Được gọi từ category.controller.js.
  async remove(maTheLoai, maNV) {
    const existing = await this.catCol.findOne({ MaTheLoai: maTheLoai });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy thể loại.");
    }

    // Bảng 24: kiểm tra không còn đầu sách nào (kể cả sách đã xóa mềm) thuộc thể loại
    const refBooksCount = await this.bookCol.countDocuments({ MaTheLoai: maTheLoai });
    if (refBooksCount > 0) {
      throw new ApiError(
        409,
        `Không thể xóa thể loại vì vẫn còn ${refBooksCount} đầu sách (bao gồm cả sách đã xóa mềm) đang thuộc thể loại này.`
      );
    }

    await this.catCol.deleteOne({ MaTheLoai: maTheLoai });
    await this.auditService.log({
      hanhDong: "Xóa thể loại",
      chiTiet: `Nhân viên ${maNV} đã xóa thể loại ${maTheLoai} - "${existing.TenTheLoai}".`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_THE_LOAI,
      maNV,
    });

    return { message: "Đã xóa thể loại thành công." };
  }
}

module.exports = CategoryService;

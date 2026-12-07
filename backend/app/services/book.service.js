const ApiError = require("../api-error");
const {
  COLLECTIONS,
  ACTIVE_BORROW_STATUSES,
  AUDIT_CATEGORIES,
} = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");
const { uploadImageBuffer, deleteImageByUrl } = require("../utils/cloudinary.util");
const AuditLogService = require("./audit-log.service");

// Tập trung xử lý nghiệp vụ và dữ liệu về danh mục sách. Được dùng bởi book.controller.js.
class BookService {
  // Giữ các collection và phụ thuộc phục vụ danh mục sách.
  constructor(client) {
    this.db = client.db();
    this.bookCol = this.db.collection(COLLECTIONS.SACH);
    this.pubCol = this.db.collection(COLLECTIONS.NHAXUATBAN);
    this.catCol = this.db.collection(COLLECTIONS.THELOAI);
    this.borrowCol = this.db.collection(COLLECTIONS.THEODOIMUONSACH);
    this.auditService = new AuditLogService(client);
  }

  // Bổ sung thông tin liên quan cho danh sách sách trước khi trả về.
  async enrichBooks(books) {
    if (!books.length) return [];
    const pubIds = [...new Set(books.map((b) => b.MaNXB).filter(Boolean))];
    const catIds = [...new Set(books.map((b) => b.MaTheLoai).filter(Boolean))];

    const [pubs, cats] = await Promise.all([
      pubIds.length
        ? this.pubCol.find({ MaNXB: { $in: pubIds } }).toArray()
        : [],
      catIds.length
        ? this.catCol.find({ MaTheLoai: { $in: catIds } }).toArray()
        : [],
    ]);

    const pubMap = Object.fromEntries(pubs.map((p) => [p.MaNXB, p]));
    const catMap = Object.fromEntries(cats.map((c) => [c.MaTheLoai, c]));

    return books.map((b) => ({
      ...b,
      TenNXB: pubMap[b.MaNXB]?.TenNXB || "Không xác định",
      TenTheLoai: catMap[b.MaTheLoai]?.TenTheLoai || "Chưa phân loại",
    }));
  }

  async search({
    q = "",
    maTheLoai = "",
    maNXB = "",
    inStockOnly = false,
    priceRange = "",
    deleted = false,
    page = 1,
    limit = 12,
  } = {}) {
    const query = { Deleted: deleted ? true : { $ne: true } };

    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: "i" };
      query.$or = [
        { TenSach: regex },
        { TacGia: regex },
        { MaSach: regex },
        { MoTa: regex },
      ];
    }
    if (maTheLoai) query.MaTheLoai = maTheLoai;
    if (maNXB) query.MaNXB = maNXB;
    if (inStockOnly === true || inStockOnly === "true") {
      query.SoQuyen = { $gt: 0 };
    }

    if (priceRange === "lt50") {
      query.DonGia = { $lt: 50000 };
    } else if (priceRange === "50to100") {
      query.DonGia = { $gte: 50000, $lte: 100000 };
    } else if (priceRange === "gt100") {
      query.DonGia = { $gt: 100000 };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * pageSize;

    const [items, total, statsAgg] = await Promise.all([
      this.bookCol
        .find(query)
        .sort({ CreatedAt: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.bookCol.countDocuments(query),
      this.bookCol
        .aggregate([
          { $match: { Deleted: { $ne: true } } },
          {
            $group: {
              _id: null,
              totalTitles: { $sum: 1 },
              totalCopies: { $sum: "$SoQuyen" },
              availableTitles: {
                $sum: { $cond: [{ $gt: ["$SoQuyen", 0] }, 1, 0] },
              },
            },
          },
        ])
        .toArray(),
    ]);

    const enriched = await this.enrichBooks(items);
    const overview = statsAgg[0] || {
      totalTitles: 0,
      totalCopies: 0,
      availableTitles: 0,
    };

    return {
      items: enriched,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      overview,
    };
  }

  // Tìm sách theo mã, có thể bao gồm bản ghi xóa mềm. Được gọi từ book.controller.js.
  async findByCode(maSach, includeDeleted = false) {
    const query = { MaSach: maSach };
    if (!includeDeleted) query.Deleted = { $ne: true };
    const book = await this.bookCol.findOne(query);
    if (!book) {
      throw new ApiError(404, "Không tìm thấy đầu sách.");
    }
    const [enriched] = await this.enrichBooks([book]);
    return enriched;
  }

  // Kiểm tra mã nhà xuất bản và thể loại trước khi ghi sách.
  async validateCatalogRefs(maNXB, maTheLoai) {
    const [pub, cat] = await Promise.all([
      this.pubCol.findOne({ MaNXB: maNXB, Deleted: { $ne: true } }),
      this.catCol.findOne({ MaTheLoai: maTheLoai }),
    ]);
    if (!pub) {
      throw new ApiError(400, "Nhà xuất bản không tồn tại hoặc đã bị xóa.");
    }
    if (!cat) {
      throw new ApiError(400, "Thể loại sách không tồn tại.");
    }
  }

  // Tạo sách từ dữ liệu đầu vào. Được gọi từ book.controller.js.
  async create(payload, file, maNV) {
    const tenSach = (payload.TenSach || "").trim();
    const tacGia = (payload.TacGia || "").trim();
    const maNXB = (payload.MaNXB || "").trim();
    const maTheLoai = (payload.MaTheLoai || "").trim();
    const rawDonGia = payload.DonGia !== undefined && payload.DonGia !== null ? String(payload.DonGia).trim() : "";
    const rawSoQuyen = payload.SoQuyen !== undefined && payload.SoQuyen !== null ? String(payload.SoQuyen).trim() : "";
    const rawNamXuatBan =
      payload.NamXuatBan !== undefined && payload.NamXuatBan !== null ? String(payload.NamXuatBan).trim() : "";
    const donGia = Number(rawDonGia);
    const soQuyen = Number(rawSoQuyen);
    const namXuatBan = Number(rawNamXuatBan);
    const moTa = (payload.MoTa || "").trim();

    if (!tenSach || !tacGia || !maNXB || !maTheLoai || !moTa || !rawDonGia || !rawSoQuyen || !rawNamXuatBan) {
      throw new ApiError(400, "Vui lòng nhập đầy đủ tất cả thông tin bắt buộc của sách.");
    }
    if (Number.isNaN(donGia) || donGia < 0) {
      throw new ApiError(400, "Đơn giá sách phải là số không âm.");
    }
    if (!Number.isInteger(soQuyen) || soQuyen < 0) {
      throw new ApiError(400, "Số quyển tồn kho phải là số nguyên không âm.");
    }
    const currentYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(namXuatBan) || namXuatBan < 1800 || namXuatBan > currentYear) {
      throw new ApiError(400, "Năm xuất bản không hợp lệ.");
    }

    let hinhAnh = typeof payload.HinhAnh === "string" ? payload.HinhAnh.trim() : "";
    if (file && file.buffer) {
      hinhAnh = await uploadImageBuffer(file.buffer, "quanlythuvien/books", file.mimetype);
    }
    if (!hinhAnh) {
      throw new ApiError(400, "Vui lòng tải lên ảnh bìa cho sách.");
    }

    await this.validateCatalogRefs(maNXB, maTheLoai);

    const now = new Date();
    const maSach = await generateCode(this.db, "SACH-", "SACH", 6);
    const doc = {
      MaSach: maSach,
      TenSach: tenSach,
      DonGia: donGia,
      SoQuyen: soQuyen,
      NamXuatBan: namXuatBan,
      TacGia: tacGia,
      HinhAnh: hinhAnh,
      MoTa: moTa,
      CreatedAt: now,
      UpdatedAt: now,
      Deleted: false,
      DeletedAt: null,
      DeletedBy: null,
      MaNXB: maNXB,
      MaTheLoai: maTheLoai,
    };

    await this.bookCol.insertOne(doc);
    await this.auditService.log({
      hanhDong: "Thêm đầu sách mới",
      chiTiet: `Nhân viên ${maNV} thêm đầu sách ${maSach} - "${tenSach}" (SL: ${soQuyen}).`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_SACH,
      maNV,
      maSach,
    });

    const [enriched] = await this.enrichBooks([doc]);
    return enriched;
  }

  // Cập nhật sách theo dữ liệu được gửi. Được gọi từ book.controller.js.
  async update(maSach, payload, file, maNV) {
    const existing = await this.bookCol.findOne({ MaSach: maSach, Deleted: { $ne: true } });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy đầu sách để cập nhật.");
    }

    const tenSach = payload.TenSach !== undefined ? String(payload.TenSach).trim() : existing.TenSach;
    const tacGia = payload.TacGia !== undefined ? String(payload.TacGia).trim() : existing.TacGia;
    const maNXB = payload.MaNXB !== undefined ? String(payload.MaNXB).trim() : existing.MaNXB;
    const maTheLoai = payload.MaTheLoai !== undefined ? String(payload.MaTheLoai).trim() : existing.MaTheLoai;
    const rawDonGia = payload.DonGia !== undefined ? String(payload.DonGia).trim() : String(existing.DonGia);
    const rawSoQuyen = payload.SoQuyen !== undefined ? String(payload.SoQuyen).trim() : String(existing.SoQuyen);
    const rawNamXuatBan =
      payload.NamXuatBan !== undefined ? String(payload.NamXuatBan).trim() : String(existing.NamXuatBan);
    const donGia = Number(rawDonGia);
    const soQuyen = Number(rawSoQuyen);
    const namXuatBan = Number(rawNamXuatBan);
    const moTa = payload.MoTa !== undefined ? String(payload.MoTa).trim() : existing.MoTa;

    if (!tenSach || !tacGia || !maNXB || !maTheLoai || !moTa || !rawDonGia || !rawSoQuyen || !rawNamXuatBan) {
      throw new ApiError(400, "Các trường thông tin của sách không được để trống.");
    }
    if (Number.isNaN(donGia) || donGia < 0) {
      throw new ApiError(400, "Đơn giá phải là số không âm.");
    }
    if (!Number.isInteger(soQuyen) || soQuyen < 0) {
      throw new ApiError(400, "Số quyển phải là số nguyên không âm.");
    }
    const currentYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(namXuatBan) || namXuatBan < 1800 || namXuatBan > currentYear) {
      throw new ApiError(400, "Năm xuất bản không hợp lệ.");
    }

    await this.validateCatalogRefs(maNXB, maTheLoai);

    let hinhAnh = existing.HinhAnh;
    if (file && file.buffer) {
      hinhAnh = await uploadImageBuffer(file.buffer, "quanlythuvien/books", file.mimetype);
    }
    if (!hinhAnh) {
      throw new ApiError(400, "Vui lòng tải lên ảnh bìa cho sách.");
    }

    const updated = await this.bookCol.findOneAndUpdate(
      { MaSach: maSach },
      {
        $set: {
          TenSach: tenSach,
          TacGia: tacGia,
          MaNXB: maNXB,
          MaTheLoai: maTheLoai,
          DonGia: donGia,
          SoQuyen: soQuyen,
          NamXuatBan: namXuatBan,
          MoTa: moTa,
          HinhAnh: hinhAnh,
          UpdatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (file && file.buffer && existing.HinhAnh && existing.HinhAnh !== hinhAnh) {
      await deleteImageByUrl(existing.HinhAnh);
    }

    await this.auditService.log({
      hanhDong: "Cập nhật thông tin sách",
      chiTiet: `Nhân viên ${maNV} cập nhật đầu sách ${maSach} - "${tenSach}" (SL: ${soQuyen}).`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_SACH,
      maNV,
      maSach,
    });

    const [enriched] = await this.enrichBooks([updated]);
    return enriched;
  }

  // Đánh dấu xóa mềm sách. Được gọi từ book.controller.js.
  async softDelete(maSach, maNV) {
    const existing = await this.bookCol.findOne({ MaSach: maSach, Deleted: { $ne: true } });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy đầu sách.");
    }

    const activeBorrows = await this.borrowCol.countDocuments({
      MaSach: maSach,
      TrangThai: { $in: ACTIVE_BORROW_STATUSES },
    });
    if (activeBorrows > 0) {
      throw new ApiError(
        409,
        `Không thể xóa vì đầu sách này còn ${activeBorrows} phiếu đang ở trạng thái Chờ duyệt, Chờ nhận hoặc Đang mượn.`
      );
    }

    const now = new Date();
    await this.bookCol.updateOne(
      { MaSach: maSach },
      { $set: { Deleted: true, DeletedAt: now, DeletedBy: maNV, UpdatedAt: now } }
    );

    await this.auditService.log({
      hanhDong: "Xóa mềm đầu sách",
      chiTiet: `Nhân viên ${maNV} đã xóa mềm đầu sách ${maSach} - "${existing.TenSach}".`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_SACH,
      maNV,
      maSach,
    });

    return { message: "Đã chuyển đầu sách vào danh sách xóa mềm (lưu 30 ngày)." };
  }

  // Khôi phục sách đã xóa mềm. Được gọi từ book.controller.js.
  async restore(maSach, maNV) {
    const existing = await this.bookCol.findOne({ MaSach: maSach, Deleted: true });
    if (!existing) {
      throw new ApiError(404, "Không tìm thấy đầu sách đã xóa mềm để khôi phục.");
    }

    // Bảng 22 - nhánh D2a: kiểm tra NXB chưa bị xóa
    const pub = await this.pubCol.findOne({ MaNXB: existing.MaNXB });
    if (!pub || pub.Deleted === true) {
      throw new ApiError(
        409,
        `Không thể khôi phục đầu sách vì Nhà xuất bản (${existing.MaNXB}) đã bị xóa. Vui lòng khôi phục NXB trước.`
      );
    }

    const updated = await this.bookCol.findOneAndUpdate(
      { MaSach: maSach },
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
      hanhDong: "Khôi phục đầu sách",
      chiTiet: `Nhân viên ${maNV} đã khôi phục đầu sách ${maSach} - "${existing.TenSach}".`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_SACH,
      maNV,
      maSach,
    });

    const [enriched] = await this.enrichBooks([updated]);
    return enriched;
  }
}

module.exports = BookService;

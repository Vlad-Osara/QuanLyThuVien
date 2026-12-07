const { COLLECTIONS } = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");

// Tập trung xử lý nghiệp vụ và dữ liệu về nhật ký kiểm toán. Được dùng bởi audit-log.controller.js,..
class AuditLogService {
  // Giữ các collection và phụ thuộc phục vụ nhật ký kiểm toán.
  constructor(client) {
    this.db = client.db();
    this.collection = this.db.collection(COLLECTIONS.NHATKYKIEMTOAN);
  }

  // Ghi lại tác nhân, hành động và đối tượng để tra cứu kiểm toán. Được gọi từ auth.service.js,..
  async log(
    {
      hanhDong,
      chiTiet,
      loaiNhatKy,
      lyDo = null,
      maNV = null,
      maDocGia = null,
      maSach = null,
      maPhieuMuon = null,
      maViPham = null,
    },
    session = null
  ) {
    const maNhatKy = await generateCode(this.db, "NK-", "NHATKY", 8, session);
    const doc = {
      MaNhatKy: maNhatKy,
      HanhDong: hanhDong,
      ChiTiet: chiTiet,
      ThoiGian: new Date(),
      LoaiNhatKy: loaiNhatKy,
      LyDo: lyDo || null,
      MaNV: maNV || null,
      MaDocGia: maDocGia || null,
      MaSach: maSach || null,
      MaPhieuMuon: maPhieuMuon || null,
      MaViPham: maViPham || null,
    };
    const options = session ? { session } : {};
    await this.collection.insertOne(doc, options);
    return doc;
  }

  // Truy vấn nhật ký theo tiêu chí lọc và phân trang. Được gọi từ audit-log.controller.js.
  async query(filters = {}) {
    const {
      maSach,
      maDocGia,
      maNV,
      maPhieuMuon,
      maViPham,
      loaiNhatKy,
      hanhDong,
      fromDate,
      toDate,
      page = 1,
      limit = 20,
    } = filters;

    const query = {};
    if (maSach) query.MaSach = { $regex: maSach.trim(), $options: "i" };
    if (maDocGia) query.MaDocGia = { $regex: maDocGia.trim(), $options: "i" };
    if (maNV) query.MaNV = { $regex: maNV.trim(), $options: "i" };
    if (maPhieuMuon) query.MaPhieuMuon = { $regex: maPhieuMuon.trim(), $options: "i" };
    if (maViPham) query.MaViPham = { $regex: maViPham.trim(), $options: "i" };
    if (loaiNhatKy) query.LoaiNhatKy = loaiNhatKy;
    if (hanhDong) query.HanhDong = { $regex: hanhDong.trim(), $options: "i" };

    if (fromDate || toDate) {
      query.ThoiGian = {};
      if (fromDate) query.ThoiGian.$gte = new Date(fromDate);
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        query.ThoiGian.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * pageSize;

    const [items, total, distinctActions] = await Promise.all([
      this.collection
        .find(query)
        .sort({ ThoiGian: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .toArray(),
      this.collection.countDocuments(query),
      this.collection.distinct("HanhDong"),
    ]);

    // Bổ sung thông tin tên sách, tên độc giả, tên nhân viên để hiển thị trực quan
    const sachCodes = [...new Set(items.map((i) => i.MaSach).filter(Boolean))];
    const dgCodes = [...new Set(items.map((i) => i.MaDocGia).filter(Boolean))];
    const nvCodes = [...new Set(items.map((i) => i.MaNV).filter(Boolean))];

    const [books, readers, staffs] = await Promise.all([
      sachCodes.length
        ? this.db
            .collection(COLLECTIONS.SACH)
            .find({ MaSach: { $in: sachCodes } }, { projection: { MaSach: 1, TenSach: 1 } })
            .toArray()
        : [],
      dgCodes.length
        ? this.db
            .collection(COLLECTIONS.DOCGIA)
            .find({ MaDocGia: { $in: dgCodes } }, { projection: { MaDocGia: 1, HoLot: 1, Ten: 1 } })
            .toArray()
        : [],
      nvCodes.length
        ? this.db
            .collection(COLLECTIONS.NHANVIEN)
            .find({ MaNV: { $in: nvCodes } }, { projection: { MaNV: 1, HoTen: 1 } })
            .toArray()
        : [],
    ]);

    const bookMap = Object.fromEntries(books.map((b) => [b.MaSach, b.TenSach]));
    const readerMap = Object.fromEntries(
      readers.map((r) => [r.MaDocGia, `${r.HoLot || ""} ${r.Ten || ""}`.trim()])
    );
    const staffMap = Object.fromEntries(staffs.map((s) => [s.MaNV, s.HoTen]));

    const enriched = items.map((item) => ({
      ...item,
      TenSach: item.MaSach ? bookMap[item.MaSach] || null : null,
      TenDocGia: item.MaDocGia ? readerMap[item.MaDocGia] || null : null,
      TenNhanVien: item.MaNV ? staffMap[item.MaNV] || null : null,
    }));

    return {
      items: enriched,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
      actions: distinctActions.filter(Boolean).sort(),
    };
  }
}

module.exports = AuditLogService;

const bcrypt = require("bcryptjs");
const config = require("../config");
const { COLLECTIONS, ROLES, ACCOUNT_STATUS } = require("../utils/constants");
const { generateCode } = require("../utils/code-generator.util");

// Tạo chỉ mục tìm kiếm, ràng buộc duy nhất và TTL khi server.js chuẩn bị MongoDB.
async function ensureIndexes(db) {
  const viphamCol = db.collection(COLLECTIONS.VIPHAM);
  try {
    const existingIndexes = await viphamCol.indexes();
    const orderCodeIdx = existingIndexes.find((idx) => idx.name === "OrderCode_1");
    if (orderCodeIdx && !orderCodeIdx.partialFilterExpression) {
      await viphamCol.dropIndex("OrderCode_1");
    }
  } catch {
    // Collection chưa tồn tại khi khởi chạy lần đầu; createIndex bên dưới sẽ tự tạo.
  }

  await Promise.all([
    // TTL index tự động xóa JWT thu hồi và mã OTP hết hạn
    db.collection(COLLECTIONS.JWTREVOCATIONS).createIndex({ ExpireAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(COLLECTIONS.JWTREVOCATIONS).createIndex({ TokenHash: 1 }, { unique: true }),
    db.collection(COLLECTIONS.PASSWORDRESETTOKEN).createIndex({ ExpireAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(COLLECTIONS.PASSWORDRESETTOKEN).createIndex({ Email: 1 }),

    // Unique business codes
    db.collection(COLLECTIONS.DOCGIA).createIndex({ MaDocGia: 1 }, { unique: true }),
    db.collection(COLLECTIONS.DOCGIA).createIndex({ Email: 1 }),
    db.collection(COLLECTIONS.NHANVIEN).createIndex({ MaNV: 1 }, { unique: true }),
    db.collection(COLLECTIONS.NHANVIEN).createIndex({ Email: 1 }),
    db.collection(COLLECTIONS.SACH).createIndex({ MaSach: 1 }, { unique: true }),
    db.collection(COLLECTIONS.THELOAI).createIndex({ MaTheLoai: 1 }, { unique: true }),
    db.collection(COLLECTIONS.NHAXUATBAN).createIndex({ MaNXB: 1 }, { unique: true }),
    db.collection(COLLECTIONS.THEODOIMUONSACH).createIndex({ MaPhieuMuon: 1 }, { unique: true }),
    db.collection(COLLECTIONS.THEODOIMUONSACH).createIndex({ MaDocGia: 1, TrangThai: 1 }),
    db.collection(COLLECTIONS.NHATKYKIEMTOAN).createIndex({ MaNhatKy: 1 }, { unique: true }),
    db.collection(COLLECTIONS.NHATKYKIEMTOAN).createIndex({ ThoiGian: -1 }),
    db.collection(COLLECTIONS.THONGBAO).createIndex({ MaThongBao: 1 }, { unique: true }),
    db.collection(COLLECTIONS.THONGBAO).createIndex({ MaNguoiNhan: 1, DaDoc: 1, ThoiGian: -1 }),
    db.collection(COLLECTIONS.YEUCAUNHANVIEN).createIndex({ MaHoSo: 1 }, { unique: true }),
    db.collection(COLLECTIONS.VIPHAM).createIndex({ MaViPham: 1 }, { unique: true }),
    db.collection(COLLECTIONS.VIPHAM).createIndex(
      { OrderCode: 1 },
      { unique: true, partialFilterExpression: { OrderCode: { $gt: 0 } } }
    ),
  ]);
}

// Khởi tạo tài khoản quản trị và danh mục mẫu trong quá trình khởi động ở server.js.
async function seedInitialData(db) {
  const adminExists = await db.collection(COLLECTIONS.NHANVIEN).findOne({
    ChucVu: ROLES.ADMIN,
    Deleted: { $ne: true },
  });

  if (!adminExists) {
    const maNV = await generateCode(db, "NV-", "NHANVIEN", 4);
    const hashed = await bcrypt.hash(config.admin.password, 10);
    const now = new Date();
    await db.collection(COLLECTIONS.NHANVIEN).insertOne({
      MaNV: maNV,
      HoTen: config.admin.name,
      Email: config.admin.email.toLowerCase(),
      MatKhau: hashed,
      ChucVu: ROLES.ADMIN,
      DiaChi: "Khu II, Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ",
      SoDienThoai: config.admin.phone,
      AnhDaiDien: null,
      TrangThai: ACCOUNT_STATUS.HOAT_DONG,
      PhienBanToken: 1,
      CreatedAt: now,
      UpdatedAt: now,
      Deleted: false,
      DeletedAt: null,
      DeletedBy: null,
      NgayKhoa: null,
    });
    console.log(`[SEED] Đã khởi tạo tài khoản ADMIN mặc định: ${config.admin.email}`);
  }

  // Seed dữ liệu danh mục mẫu nếu CSDL hoàn toàn trống để dễ chạy thử nghiệm
  const categoryCount = await db.collection(COLLECTIONS.THELOAI).countDocuments();
  if (categoryCount === 0) {
    const now = new Date();
    const categories = [
      { TenTheLoai: "Công nghệ thông tin", MoTa: "Giáo trình, tài liệu lập trình, mạng máy tính và khoa học dữ liệu." },
      { TenTheLoai: "Văn học Việt Nam", MoTa: "Tiểu thuyết, truyện ngắn, tác phẩm văn học kinh điển Việt Nam." },
      { TenTheLoai: "Kỹ năng và Phát triển bản thân", MoTa: "Sách kỹ năng mềm, tư duy phản biện, quản lý thời gian." },
      { TenTheLoai: "Khoa học tự nhiên và Toán học", MoTa: "Giải tích, đại số tuyến tính, vật lý đại cương và xác suất thống kê." },
      { TenTheLoai: "Văn học thiếu nhi", MoTa: "Sách văn học dành cho thiếu nhi và lứa tuổi học đường." },
    ];
    for (const c of categories) {
      const maTheLoai = await generateCode(db, "TL", "THELOAI", 3);
      await db.collection(COLLECTIONS.THELOAI).insertOne({
        MaTheLoai: maTheLoai,
        TenTheLoai: c.TenTheLoai,
        MoTa: c.MoTa,
        CreatedAt: now,
      });
    }
  }

  const pubCount = await db.collection(COLLECTIONS.NHAXUATBAN).countDocuments();
  if (pubCount === 0) {
    const now = new Date();
    const publishers = [
      { TenNXB: "Nhà Xuất Bản Trẻ", DiaChi: "161B Lý Chính Thắng, Phường Võ Thị Sáu, Quận 3, TP.HCM" },
      { TenNXB: "Nhà Xuất Bản Giáo Dục Việt Nam", DiaChi: "81 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội" },
      { TenNXB: "Nhà Xuất Bản Kim Đồng", DiaChi: "55 Quang Trung, Hai Bà Trưng, Hà Nội" },
      { TenNXB: "Nhà Xuất Bản Khoa Học và Kỹ Thuật", DiaChi: "70 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội" },
    ];
    for (const p of publishers) {
      const maNXB = await generateCode(db, "NXB-", "NHAXUATBAN", 4);
      await db.collection(COLLECTIONS.NHAXUATBAN).insertOne({
        MaNXB: maNXB,
        TenNXB: p.TenNXB,
        DiaChi: p.DiaChi,
        CreatedAt: now,
        UpdatedAt: now,
        Deleted: false,
        DeletedAt: null,
        DeletedBy: null,
      });
    }
  }

  //const bookCount = await db.collection(COLLECTIONS.SACH).countDocuments();
//   if (bookCount === 0) {
//     const cats = await db.collection(COLLECTIONS.THELOAI).find({}).toArray();
//     const pubs = await db.collection(COLLECTIONS.NHAXUATBAN).find({ Deleted: { $ne: true } }).toArray();
//     // Đổi tên thể loại của sách mẫu thành mã, dùng thể loại đầu nếu không khớp.
//     const catByName = (name) => cats.find((c) => c.TenTheLoai === name)?.MaTheLoai || cats[0]?.MaTheLoai;
//     // Đổi tên nhà xuất bản của sách mẫu thành mã, dùng nhà xuất bản đầu nếu không khớp.
//     const pubByName = (name) => pubs.find((p) => p.TenNXB === name)?.MaNXB || pubs[0]?.MaNXB;

//     // Tạo ảnh bìa SVG dạng data URI cho sách mẫu.
//     const buildCoverDataUri = (title, bgColor) => {
//       const safeTitle = String(title).replace(/[<>&"']/g, "");
//       const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="440" viewBox="0 0 320 440"><rect width="320" height="440" rx="16" fill="${bgColor}"/><rect x="20" y="20" width="280" height="400" rx="10" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2"/><text x="160" y="200" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="20" font-weight="bold">${safeTitle.slice(0, 24)}</text><text x="160" y="240" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="Arial, sans-serif" font-size="13">Thư Viện Trung Tâm</text></svg>`;
//       return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
//     };

//     const now = new Date();
//     const sampleBooks = [
//       {
//         TenSach: "Tin Học Đại Cương",
//         TacGia: "Lương Hải Châu",
//         NamXuatBan: 2020,
//         DonGia: 65000,
//         SoQuyen: 8,
//         MaTheLoai: catByName("Công nghệ thông tin"),
//         MaNXB: pubByName("Nhà Xuất Bản Giáo Dục Việt Nam"),
//         HinhAnh: buildCoverDataUri("Tin Học Đại Cương", "#1d4ed8"),
//         MoTa: "Giáo trình nền tảng về hệ thống máy tính, thuật toán và lập trình căn bản cho sinh viên đại học.",
//       },
//       {
//         TenSach: "Toán Cao Cấp - Tập 1: Giải Tích",
//         TacGia: "Nguyễn Đình Trí (Chủ biên)",
//         NamXuatBan: 2022,
//         DonGia: 75000,
//         SoQuyen: 10,
//         MaTheLoai: catByName("Khoa học tự nhiên và Toán học"),
//         MaNXB: pubByName("Nhà Xuất Bản Giáo Dục Việt Nam"),
//         HinhAnh: buildCoverDataUri("Toán Cao Cấp - Tập 1", "#0f766e"),
//         MoTa: "Trình bày hệ thống kiến thức giới hạn, đạo hàm, tích phân và chuỗi số dành cho khối ngành kỹ thuật.",
//       },
//       {
//         TenSach: "Mắt Biếc",
//         TacGia: "Nguyễn Nhật Ánh",
//         NamXuatBan: 2019,
//         DonGia: 95000,
//         SoQuyen: 4,
//         MaTheLoai: catByName("Văn học Việt Nam"),
//         MaNXB: pubByName("Nhà Xuất Bản Trẻ"),
//         HinhAnh: buildCoverDataUri("Mắt Biếc", "#7c3aed"),
//         MoTa: "Tác phẩm tiêu biểu của nhà văn Nguyễn Nhật Ánh kể về mối tình đơn phương gắn với làng Đo Đo.",
//       },
//       {
//         TenSach: "Cánh Đồng Bất Tận",
//         TacGia: "Nguyễn Ngọc Tư",
//         NamXuatBan: 2017,
//         DonGia: 80000,
//         SoQuyen: 3,
//         MaTheLoai: catByName("Văn học Việt Nam"),
//         MaNXB: pubByName("Nhà Xuất Bản Kim Đồng"),
//         HinhAnh: buildCoverDataUri("Cánh Đồng Bất Tận", "#b45309"),
//         MoTa: "Tập truyện ngắn đậm chất miền Tây Nam Bộ khắc họa thân phận con người vùng sông nước.",
//       },
//       {
//         TenSach: "Tuổi Trẻ Đáng Giá Bao Nhiêu?",
//         TacGia: "Rosie Nguyễn",
//         NamXuatBan: 2018,
//         DonGia: 89000,
//         SoQuyen: 6,
//         MaTheLoai: catByName("Kỹ năng và Phát triển bản thân"),
//         MaNXB: pubByName("Nhà Xuất Bản Trẻ"),
//         HinhAnh: buildCoverDataUri("Tuổi Trẻ Đáng Giá", "#be123c"),
//         MoTa: "Cuốn sách truyền cảm hứng học tập, rèn luyện kỹ năng và định hướng bản thân cho sinh viên.",
//       },
//       {
//         TenSach: "Cho Tôi Xin Một Vé Đi Tuổi Thơ",
//         TacGia: "Nguyễn Nhật Ánh",
//         NamXuatBan: 2021,
//         DonGia: 90000,
//         SoQuyen: 5,
//         MaTheLoai: catByName("Văn học thiếu nhi"),
//         MaNXB: pubByName("Nhà Xuất Bản Trẻ"),
//         HinhAnh: buildCoverDataUri("Một Vé Đi Tuổi Thơ", "#0369a1"),
//         MoTa: "Những câu chuyện hồn nhiên, dí dỏm giúp người đọc nhìn lại thế giới tuổi thơ trong trẻo.",
//       },
//     ];

//     for (const b of sampleBooks) {
//       const maSach = await generateCode(db, "SACH-", "SACH", 6);
//       await db.collection(COLLECTIONS.SACH).insertOne({
//         MaSach: maSach,
//         TenSach: b.TenSach,
//         DonGia: b.DonGia,
//         SoQuyen: b.SoQuyen,
//         NamXuatBan: b.NamXuatBan,
//         TacGia: b.TacGia,
//         HinhAnh: b.HinhAnh,
//         MoTa: b.MoTa,
//         CreatedAt: now,
//         UpdatedAt: now,
//         Deleted: false,
//         DeletedAt: null,
//         DeletedBy: null,
//         MaNXB: b.MaNXB,
//         MaTheLoai: b.MaTheLoai,
//       });
//     }
//   }
}

module.exports = {
  ensureIndexes,
  seedInitialData,
};

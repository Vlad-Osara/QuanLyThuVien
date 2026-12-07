const cron = require("node-cron");
const MongoDB = require("../utils/mongodb.util");
const {
  COLLECTIONS,
  BORROW_STATUS,
  VIOLATION_TYPES,
  AUDIT_CATEGORIES,
  BUSINESS_RULES,
} = require("../utils/constants");
const { endOfDayAfterDays, addDays } = require("../utils/code-generator.util");
const { deleteImageByUrl } = require("../utils/cloudinary.util");
const ViolationService = require("./violation.service");
const AuditLogService = require("./audit-log.service");

// Xử lý các phiếu đã quá hạn nhận trong tác vụ định kỳ.
async function processExpiredPickups(client) {
  const db = client.db();
  const borrowCol = db.collection(COLLECTIONS.THEODOIMUONSACH);
  const bookCol = db.collection(COLLECTIONS.SACH);
  const violationService = new ViolationService(client);
  const auditService = new AuditLogService(client);

  const waitingPickups = await borrowCol
    .find({ TrangThai: BORROW_STATUS.CHO_NHAN })
    .toArray();

  const now = new Date();
  for (const borrow of waitingPickups) {
    // Xác định ngày cơ sở để tính quá hạn từ đó hủy phiếu: Ngày duyệt > Ngày cập nhật > Ngày tạo
    const baseDate = borrow.NgayDuyet || borrow.UpdatedAt || borrow.CreatedAt;
    if (!baseDate) continue;
    const cancelCutoff = endOfDayAfterDays(baseDate, BUSINESS_RULES.PICKUP_EXPIRE_CANCEL_DAYS);
    if (now <= cancelCutoff) continue;

    await MongoDB.withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const updated = await borrowCol.findOneAndUpdate(
        { MaPhieuMuon: borrow.MaPhieuMuon, TrangThai: BORROW_STATUS.CHO_NHAN },
        {
          $set: {
            TrangThai: BORROW_STATUS.DA_HUY,
            GhiChu: "Hệ thống tự động hủy do quá hạn nhận sách (vượt quá 7 ngày kể từ ngày duyệt).",
            UpdatedAt: now,
          },
        },
        { ...opts, returnDocument: "after" }
      );
      if (!updated) return;

      await bookCol.updateOne(
        { MaSach: borrow.MaSach },
        { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } },
        opts
      );

      await violationService.recordViolation(
        {
          maDocGia: borrow.MaDocGia,
          maPhieuMuon: borrow.MaPhieuMuon,
          loaiViPham: VIOLATION_TYPES.CHO_QUA_HAN,
          ghiChu: "Không đến nhận sách sau 7 ngày kể từ ngày duyệt phiếu.",
        },
        session
      );

      await auditService.log(
        {
          hanhDong: "Hủy phiếu chờ quá hạn",
          chiTiet: `Hệ thống tự động hủy phiếu ${borrow.MaPhieuMuon} do quá 7 ngày chưa nhận sách và ghi nhận vi phạm ChoQuaHan.`,
          loaiNhatKy: AUDIT_CATEGORIES.MUON_TRA_SACH,
          maDocGia: borrow.MaDocGia,
          maSach: borrow.MaSach,
          maPhieuMuon: borrow.MaPhieuMuon,
        },
        session
      );
    });
  }
}

// Dọn các bản ghi xóa mềm đã hết thời gian lưu giữ.
async function purgeSoftDeletedRecords(client) {
  const db = client.db();
  const now = new Date();
  const auditService = new AuditLogService(client);

  // 1. Xóa vĩnh viễn DOCGIA và NHANVIEN đã xóa mềm >= 180 ngày (giữ nguyên lịch sử mượn trả & audit)
  const userCutoff = addDays(now, -BUSINESS_RULES.USER_PURGE_DAYS);

  const expiredReaders = await db
    .collection(COLLECTIONS.DOCGIA)
    .find({ Deleted: true, DeletedAt: { $lte: userCutoff } })
    .toArray();

  for (const reader of expiredReaders) {
    await db.collection(COLLECTIONS.DOCGIA).deleteOne({ MaDocGia: reader.MaDocGia });
    if (reader.AnhDaiDien) await deleteImageByUrl(reader.AnhDaiDien);
    await auditService.log({
      hanhDong: "Xóa vĩnh viễn độc giả",
      chiTiet: `Hệ thống tự động xóa vĩnh viễn tài khoản độc giả ${reader.MaDocGia} (${reader.Email}) sau 180 ngày xóa mềm.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maDocGia: reader.MaDocGia,
    });
  }

  const expiredStaff = await db
    .collection(COLLECTIONS.NHANVIEN)
    .find({ Deleted: true, DeletedAt: { $lte: userCutoff } })
    .toArray();

  for (const staff of expiredStaff) {
    await db.collection(COLLECTIONS.NHANVIEN).deleteOne({ MaNV: staff.MaNV });
    if (staff.AnhDaiDien) await deleteImageByUrl(staff.AnhDaiDien);
    await auditService.log({
      hanhDong: "Xóa vĩnh viễn nhân viên",
      chiTiet: `Hệ thống tự động xóa vĩnh viễn tài khoản nhân viên ${staff.MaNV} (${staff.Email}) sau 180 ngày xóa mềm.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_TAI_KHOAN,
      maNV: staff.MaNV,
    });
  }

  // 2. Xóa vĩnh viễn SACH đã xóa mềm >= 30 ngày
  const catalogCutoff = addDays(now, -BUSINESS_RULES.CATALOG_PURGE_DAYS);
  const expiredBooks = await db
    .collection(COLLECTIONS.SACH)
    .find({ Deleted: true, DeletedAt: { $lte: catalogCutoff } })
    .toArray();

  for (const book of expiredBooks) {
    await db.collection(COLLECTIONS.SACH).deleteOne({ MaSach: book.MaSach });
    if (book.HinhAnh) await deleteImageByUrl(book.HinhAnh);
    await auditService.log({
      hanhDong: "Xóa vĩnh viễn sách",
      chiTiet: `Hệ thống tự động xóa vĩnh viễn đầu sách ${book.MaSach} (${book.TenSach}) sau 30 ngày xóa mềm.`,
      loaiNhatKy: AUDIT_CATEGORIES.QUAN_LY_SACH,
      maSach: book.MaSach,
    });
  }

  // 3. Xóa vĩnh viễn NHAXUATBAN đã xóa mềm >= 30 ngày và không còn đầu sách nào tham chiếu
  const expiredPublishers = await db
    .collection(COLLECTIONS.NHAXUATBAN)
    .find({ Deleted: true, DeletedAt: { $lte: catalogCutoff } })
    .toArray();

  for (const pub of expiredPublishers) {
    const remainingBooks = await db
      .collection(COLLECTIONS.SACH)
      .countDocuments({ MaNXB: pub.MaNXB });
    if (remainingBooks === 0) {
      await db.collection(COLLECTIONS.NHAXUATBAN).deleteOne({ MaNXB: pub.MaNXB });
      await auditService.log({
        hanhDong: "Xóa vĩnh viễn NXB",
        chiTiet: `Hệ thống tự động xóa vĩnh viễn nhà xuất bản ${pub.MaNXB} (${pub.TenNXB}) sau 30 ngày xóa mềm.`,
        loaiNhatKy: AUDIT_CATEGORIES.NXB,
      });
    }
  }
}

let scheduledTask = null;

// Đăng ký các tác vụ định kỳ sau khi kết nối MongoDB.
function startScheduledJobs(client) {
  if (scheduledTask) return scheduledTask;

  // Chạy mỗi giờ tại phút thứ 5
  scheduledTask = cron.schedule("5 * * * *", async () => {
    try {
      await processExpiredPickups(client);
      await purgeSoftDeletedRecords(client);
    } catch (err) {
      console.error("[CRON ERROR]", err);
    }
  });

  // Chạy 1 lần ngay khi server khởi động (không chặn startServer)
  setTimeout(async () => {
    try {
      await processExpiredPickups(client);
      await purgeSoftDeletedRecords(client);
    } catch (err) {
      console.error("[STARTUP CRON ERROR]", err);
    }
  }, 3000);

  return scheduledTask;
}

module.exports = {
  processExpiredPickups,
  purgeSoftDeletedRecords,
  startScheduledJobs,
};

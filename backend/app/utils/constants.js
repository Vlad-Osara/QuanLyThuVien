const COLLECTIONS = {
  DOCGIA: "DOCGIA",
  NHANVIEN: "NHANVIEN",
  SACH: "SACH",
  THELOAI: "THELOAI",
  NHAXUATBAN: "NHAXUATBAN",
  THEODOIMUONSACH: "THEODOIMUONSACH",
  NHATKYKIEMTOAN: "NHATKYKIEMTOAN",
  THONGBAO: "THONGBAO",
  YEUCAUNHANVIEN: "YEUCAUNHANVIEN",
  PASSWORDRESETTOKEN: "PASSWORDRESETTOKEN",
  JWTREVOCATIONS: "JWTREVOCATIONS",
  VIPHAM: "VIPHAM",
  COUNTERS: "COUNTERS",
};

const ROLES = {
  USER: "USER",
  STAFF: "STAFF",
  ADMIN: "ADMIN",
};

const ACCOUNT_STATUS = {
  HOAT_DONG: "HoatDong",
  KHOA: "Khoa",
  DANH_SACH_DEN: "DanhSachDen",
};

const BORROW_STATUS = {
  CHO_DUYET: "ChoDuyet",
  CHO_NHAN: "ChoNhan",
  DANG_MUON: "DangMuon",
  DA_TRA: "DaTra",
  MAT_SACH: "MatSach",
  TU_CHOI: "TuChoi",
  DA_HUY: "DaHuy",
  HU_HONG_HOAN_TOAN: "HuHongHoanToan",
  HU_HAO: "HuHao",
  NHAN_TRE: "NhanTre",
};

const ACTIVE_BORROW_STATUSES = [
  BORROW_STATUS.CHO_DUYET,
  BORROW_STATUS.CHO_NHAN,
  BORROW_STATUS.DANG_MUON,
];

const VIOLATION_TYPES = {
  CHO_QUA_HAN: "ChoQuaHan",
  NHAN_TRE: "NhanTre",
  TRA_TRE: "TraTre",
  MAT_SACH: "MatSach",
  HU_HONG_HOAN_TOAN: "HuHongHoanToan",
  HU_HAO: "HuHao",
};

const PAYMENT_STATUS = {
  CHUA_THANH_TOAN: "ChuaThanhToan",
  DA_THANH_TOAN: "DaThanhToan",
  KHONG_PHAT_SINH: "KhongPhatSinh",
};

const AUDIT_CATEGORIES = {
  VI_PHAM: "ViPham",
  THANH_TOAN: "ThanhToan",
  QUAN_LY_TAI_KHOAN: "QuanLyTaiKhoan",
  QUAN_LY_SACH: "QuanLySach",
  MUON_TRA_SACH: "MuonTraSach",
  NXB: "NXB",
  QUAN_LY_THE_LOAI: "QuanLyTheLoai",
  UNG_TUYEN: "UngTuyen",
};

const STAFF_APP_STATUS = {
  CHO_DUYET: "ChoDuyet",
  DA_DUYET: "DaDuyet",
  TU_CHOI: "TuChoi",
};

const BUSINESS_RULES = {
  MAX_ACTIVE_BORROWS: 3,
  PICKUP_DEADLINE_DAYS: 3, // Cuối ngày thứ 3 kể từ ngày duyệt
  PICKUP_EXPIRE_CANCEL_DAYS: 7, // Cuối ngày thứ 7 kể từ ngày duyệt -> ChoQuaHan
  BORROW_DURATION_DAYS: 14, // 14 ngày kể từ ngày giao
  MAX_RENEWALS: 1,
  RENEWAL_EXTRA_DAYS: 7,
  DAMAGE_TOTAL_LOSS_THRESHOLD: 20, // >= 20% -> HuHongHoanToan
  LATE_FEE_PER_DAY: 2000, // 2.000 VNĐ / ngày
  BLACKLIST_THRESHOLD: 3, // > 3 điểm tiêu cực -> DanhSachDen
  SOFT_DELETE_LOCK_DAYS: 30, // Khóa từ 30 ngày mới được xóa mềm
  USER_PURGE_DAYS: 180, // 180 ngày sau xóa mềm -> xóa vĩnh viễn
  CATALOG_PURGE_DAYS: 30, // 30 ngày sau xóa mềm sách/NXB -> xóa vĩnh viễn
  OTP_EXPIRES_MINUTES: 10,
};

module.exports = {
  COLLECTIONS,
  ROLES,
  ACCOUNT_STATUS,
  BORROW_STATUS,
  ACTIVE_BORROW_STATUSES,
  VIOLATION_TYPES,
  PAYMENT_STATUS,
  AUDIT_CATEGORIES,
  STAFF_APP_STATUS,
  BUSINESS_RULES,
};

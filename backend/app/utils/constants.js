// Tên collection MongoDB dùng chung giữa service, middleware và dữ liệu khởi tạo.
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

// Mã vai trò dùng khi phát JWT và phân quyền API.
const ROLES = {
  USER: "USER",
  STAFF: "STAFF",
  ADMIN: "ADMIN",
};

// Trạng thái tài khoản dùng trong xác thực và quản trị.
const ACCOUNT_STATUS = {
  HOAT_DONG: "HoatDong",
  KHOA: "Khoa",
  DANH_SACH_DEN: "DanhSachDen",
};

// Trạng thái phiếu dùng để kiểm tra các bước mượn và trả.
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

// Các trạng thái được tính vào nhóm phiếu đang hoạt động.
const ACTIVE_BORROW_STATUSES = [
  BORROW_STATUS.CHO_DUYET,
  BORROW_STATUS.CHO_NHAN,
  BORROW_STATUS.DANG_MUON,
];

// Mã lý do để ghi nhận và thống kê vi phạm.
const VIOLATION_TYPES = {
  CHO_QUA_HAN: "ChoQuaHan",
  NHAN_TRE: "NhanTre",
  TRA_TRE: "TraTre",
  MAT_SACH: "MatSach",
  HU_HONG_HOAN_TOAN: "HuHongHoanToan",
  HU_HAO: "HuHao",
};

// Trạng thái thu tiền để lọc và xử lý vi phạm.
const PAYMENT_STATUS = {
  CHUA_THANH_TOAN: "ChuaThanhToan",
  DA_THANH_TOAN: "DaThanhToan",
  KHONG_PHAT_SINH: "KhongPhatSinh",
};

// Nhóm nghiệp vụ phân loại nhật ký kiểm toán.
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

// Trạng thái hồ sơ dùng khi nộp, tra cứu và xét duyệt.
const STAFF_APP_STATUS = {
  CHO_DUYET: "ChoDuyet",
  DA_DUYET: "DaDuyet",
  TU_CHOI: "TuChoi",
};

// Các giới hạn dùng chung cho mượn sách, vi phạm và vòng đời dữ liệu.
const BUSINESS_RULES = {
  // Số phiếu đang hoạt động tối đa khi độc giả tạo yêu cầu mượn.
  MAX_ACTIVE_BORROWS: 3,
  // Số ngày từ lúc duyệt để tính hạn nhận sách đúng hạn.
  PICKUP_DEADLINE_DAYS: 3, // Cuối ngày thứ 3 kể từ ngày duyệt
  // Số ngày từ lúc duyệt để tính hạn hủy phiếu chưa nhận.
  PICKUP_EXPIRE_CANCEL_DAYS: 7, // Cuối ngày thứ 7 kể từ ngày duyệt -> ChoQuaHan
  // Số ngày mượn tính từ lúc nhân viên giao sách.
  BORROW_DURATION_DAYS: 14, // 14 ngày kể từ ngày giao
  // Số lượt tối đa mà một phiếu được gia hạn.
  MAX_RENEWALS: 1,
  // Số ngày cộng thêm vào hạn trả trong một lần gia hạn.
  RENEWAL_EXTRA_DAYS: 7,
  // Ngưỡng phần trăm được phân loại là hư hỏng hoàn toàn.
  DAMAGE_TOTAL_LOSS_THRESHOLD: 20, // >= 20% -> HuHongHoanToan
  // Tiền phạt tính theo VNĐ cho một ngày trả trễ.
  LATE_FEE_PER_DAY: 2000, // 2.000 VNĐ / ngày
  // Điểm tiêu cực phải vượt qua để đưa độc giả vào danh sách đen.
  BLACKLIST_THRESHOLD: 3, // > 3 điểm tiêu cực -> DanhSachDen
  // Số ngày khóa tối thiểu trước khi được phép xóa mềm tài khoản.
  SOFT_DELETE_LOCK_DAYS: 30, // Khóa từ 30 ngày mới được xóa mềm
  // Số ngày giữ tài khoản đã xóa mềm trước khi tác vụ định kỳ dọn.
  USER_PURGE_DAYS: 180, // 180 ngày sau xóa mềm -> xóa vĩnh viễn
  // Số ngày giữ sách và nhà xuất bản đã xóa mềm trước khi dọn.
  CATALOG_PURGE_DAYS: 30, // 30 ngày sau xóa mềm sách/NXB -> xóa vĩnh viễn
  // Thời gian hiệu lực của mã đặt lại mật khẩu tính theo phút.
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

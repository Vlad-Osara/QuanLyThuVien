import { defineStore } from "pinia";

// Khóa localStorage chứa token riêng của cổng này.
const TOKEN_KEY = "staff_token";
// Khóa localStorage chứa hồ sơ đang đăng nhập của cổng này.
const USER_KEY = "staff_user";

// Đọc thông tin người dùng từ localStorage khi tạo store, trả null nếu dữ liệu lỗi.
function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Khai báo Pinia store phiên dùng chung cho router, Axios và giao diện.
export const useAuthStore = defineStore("staffAuth", {
  // Khôi phục token và người dùng đã lưu khi tạo Pinia store.
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || "",
    user: loadUser(),
    unreadCount: 0,
  }),
  // Khai báo trạng thái dẫn xuất để giao diện và router kiểm tra phiên.
  getters: {
    // Xác định phiên có cả token và dữ liệu người dùng để giao diện điều hướng.
    isAuthenticated: (state) => Boolean(state.token && state.user),
    // Xác định vai trò quản trị để hiển thị chức năng nội bộ.
    isAdmin: (state) => state.user?.ChucVu === "ADMIN" || state.user?.VaiTro === "ADMIN",
  },
  // Gom thao tác cập nhật phiên và số thông báo chưa đọc.
  actions: {
    setSession(token, user) {
      this.token = token;
      this.user = user;
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    updateUser(user) {
      this.user = user;
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    setUnreadCount(count) {
      this.unreadCount = Number(count) || 0;
    },
    clearSession() {
      this.token = "";
      this.user = null;
      this.unreadCount = 0;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },
  },
});

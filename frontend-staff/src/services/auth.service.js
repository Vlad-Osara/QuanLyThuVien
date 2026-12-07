import createApiClient from "./api.service";

// Tập trung các lời gọi API về xác thực và phiên đăng nhập. Được dùng bởi StaffHeader.vue, StaffForgotPasswordView.vue, StaffLoginView.vue.
class AuthService {
  // Khởi tạo Axios client với tiền tố API dùng cho xác thực và phiên đăng nhập.
  constructor() {
    this.api = createApiClient("/auth");
  }

  // Đăng nhập bằng thông tin từ biểu mẫu. Được gọi từ StaffLoginView.vue.
  async login(data) {
    return (await this.api.post("/staff/login", data)).data;
  }

  // Kết thúc phiên đăng nhập hiện tại. Được gọi từ StaffHeader.vue.
  async logout() {
    return (await this.api.post("/logout")).data;
  }

  // Yêu cầu gửi OTP đặt lại mật khẩu cho cổng tương ứng. Được gọi từ StaffForgotPasswordView.vue.
  async requestPasswordReset(email) {
    return (await this.api.post("/password-reset/request", { Email: email, portal: "staff" })).data;
  }

  // Xác nhận OTP và cập nhật mật khẩu. Được gọi từ StaffForgotPasswordView.vue.
  async confirmPasswordReset(data) {
    return (await this.api.post("/password-reset/confirm", { ...data, portal: "staff" })).data;
  }
}

export default new AuthService();

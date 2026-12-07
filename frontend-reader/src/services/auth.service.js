import createApiClient from "./api.service";

// Tập trung các lời gọi API về xác thực và phiên đăng nhập. Được dùng bởi ReaderHeader.vue, ForgotPasswordView.vue, LoginView.vue, RegisterView.vue.
class AuthService {
  // Khởi tạo Axios client với tiền tố API dùng cho xác thực và phiên đăng nhập.
  constructor() {
    this.api = createApiClient("/auth");
  }

  // Đăng ký tài khoản độc giả từ dữ liệu biểu mẫu. Được gọi từ RegisterView.vue.
  async register(data) {
    return (await this.api.post("/reader/register", data)).data;
  }

  // Đăng nhập bằng thông tin từ biểu mẫu. Được gọi từ LoginView.vue.
  async login(data) {
    return (await this.api.post("/reader/login", data)).data;
  }

  // Gửi ID token Google để đăng nhập độc giả. Được gọi từ LoginView.vue.
  async loginWithGoogle(idToken) {
    return (await this.api.post("/reader/google", { idToken })).data;
  }

  // Kết thúc phiên đăng nhập hiện tại. Được gọi từ ReaderHeader.vue.
  async logout() {
    return (await this.api.post("/logout")).data;
  }

  // Yêu cầu gửi OTP đặt lại mật khẩu cho cổng tương ứng. Được gọi từ ForgotPasswordView.vue.
  async requestPasswordReset(email) {
    return (await this.api.post("/password-reset/request", { Email: email, portal: "reader" })).data;
  }

  // Xác nhận OTP và cập nhật mật khẩu. Được gọi từ ForgotPasswordView.vue.
  async confirmPasswordReset(data) {
    return (await this.api.post("/password-reset/confirm", { ...data, portal: "reader" })).data;
  }
}

export default new AuthService();

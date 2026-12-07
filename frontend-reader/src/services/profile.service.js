import createApiClient from "./api.service";

// Tập trung các lời gọi API về hồ sơ tài khoản. Được dùng bởi ProfileView.vue.
class ProfileService {
  // Khởi tạo Axios client với tiền tố API dùng cho hồ sơ tài khoản.
  constructor() {
    this.api = createApiClient("/profile");
  }

  // Lấy hồ sơ của tài khoản hiện tại. Được gọi từ ProfileView.vue.
  async get() {
    return (await this.api.get("/")).data;
  }

  // Cập nhật hồ sơ theo dữ liệu được gửi. Được gọi từ ProfileView.vue. Truyền FormData để gửi kèm tệp.
  async update(formData) {
    return (await this.api.put("/", formData)).data;
  }
}

export default new ProfileService();

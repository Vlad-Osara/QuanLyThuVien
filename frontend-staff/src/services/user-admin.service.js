import createApiClient from "./api.service";

// Tập trung các lời gọi API về quản trị tài khoản. Được dùng bởi AdminUsersView.vue.
class UserAdminService {
  // Khởi tạo Axios client với tiền tố API dùng cho quản trị tài khoản.
  constructor() {
    this.api = createApiClient("/admin/users");
  }

  // Lấy danh sách tài khoản theo bộ lọc và phân trang. Được gọi từ AdminUsersView.vue.
  async listUsers(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Khóa tài khoản theo mã và lý do quản trị. Được gọi từ AdminUsersView.vue.
  async lockUser(targetId, reason) {
    return (await this.api.post(`/${targetId}/lock`, { LyDo: reason })).data;
  }

  // Mở khóa tài khoản theo mã và lý do quản trị. Được gọi từ AdminUsersView.vue.
  async unlockUser(targetId, reason) {
    return (await this.api.post(`/${targetId}/unlock`, { LyDo: reason })).data;
  }

  // Lấy vi phạm theo mã độc giả cho quản trị viên. Được gọi từ AdminUsersView.vue.
  async getReaderViolations(maDocGia) {
    return (await this.api.get(`/readers/${maDocGia}/violations`)).data;
  }

  // Đưa độc giả ra khỏi danh sách đen và cập nhật điểm tiêu cực. Được gọi từ AdminUsersView.vue.
  async removeFromBlacklist(maDocGia, data) {
    return (await this.api.post(`/readers/${maDocGia}/unblacklist`, data)).data;
  }

  // Đánh dấu xóa mềm tài khoản đích. Được gọi từ AdminUsersView.vue.
  async softDeleteUser(targetId) {
    return (await this.api.delete(`/${targetId}`)).data;
  }

  // Phục hồi tài khoản đã xóa mềm theo mã. Được gọi từ AdminUsersView.vue.
  async restoreUser(targetId) {
    return (await this.api.post(`/${targetId}/restore`)).data;
  }
}

export default new UserAdminService();

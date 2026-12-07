import createApiClient from "./api.service";

// Tập trung các lời gọi API về phiếu mượn và trả sách. Được dùng bởi BorrowConfirmModal.vue, ProfileView.vue.
class BorrowService {
  // Khởi tạo Axios client với tiền tố API dùng cho phiếu mượn và trả sách.
  constructor() {
    this.api = createApiClient("/borrows");
  }

  // Tạo phiếu mượn từ dữ liệu đầu vào. Được gọi từ BorrowConfirmModal.vue.
  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  // Lấy danh sách phiếu mượn của độc giả đang đăng nhập. Được gọi từ ProfileView.vue.
  async getMyBorrows(params = {}) {
    return (await this.api.get("/me", { params })).data;
  }

  // Gửi yêu cầu hủy phiếu theo mã. Được gọi từ ProfileView.vue.
  async cancel(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/cancel`)).data;
  }

  // Gửi yêu cầu gia hạn theo mã phiếu. Được gọi từ ProfileView.vue.
  async extend(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/extend`)).data;
  }
}

export default new BorrowService();

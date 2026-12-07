import createApiClient from "./api.service";

// Tập trung các lời gọi API về vi phạm và thanh toán. Được dùng bởi ViolationsView.vue.
class ViolationService {
  // Khởi tạo Axios client với tiền tố API dùng cho vi phạm và thanh toán.
  constructor() {
    this.api = createApiClient("/violations");
  }

  // Lấy dữ liệu phân trang cho màn hình vi phạm của độc giả. Được gọi từ ViolationsView.vue.
  async getMyViolations(params = {}) {
    return (await this.api.get("/me", { params })).data;
  }

  // Yêu cầu backend trả liên kết PayOS theo mã vi phạm. Được gọi từ ViolationsView.vue.
  async createPayosLink(maViPham) {
    return (await this.api.post(`/${maViPham}/payos-link`)).data;
  }
}

export default new ViolationService();

import createApiClient from "./api.service";

// Tập trung các lời gọi API về phiếu mượn và trả sách. Được dùng bởi LossDamageModal.vue, RejectBorrowModal.vue, ReturnBorrowModal.vue, ManagerBorrowsView.vue.
class BorrowService {
  // Khởi tạo Axios client với tiền tố API dùng cho phiếu mượn và trả sách.
  constructor() {
    this.api = createApiClient("/borrows");
  }

  // Lấy danh sách nghiệp vụ theo bộ lọc được truyền vào. Được gọi từ ManagerBorrowsView.vue.
  async listAll(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Duyệt phiếu mượn và chuyển sang bước xử lý tiếp theo. Được gọi từ ManagerBorrowsView.vue.
  async approve(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/approve`)).data;
  }

  // Từ chối phiếu mượn và ghi lý do đi kèm. Được gọi từ RejectBorrowModal.vue.
  async reject(maPhieuMuon, data) {
    return (await this.api.post(`/${maPhieuMuon}/reject`, data)).data;
  }

  // Xác nhận giao sách để bắt đầu thời hạn mượn. Được gọi từ ManagerBorrowsView.vue.
  async deliver(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/deliver`)).data;
  }

  // Xác nhận trả sách và xử lý quá hạn nếu có. Được gọi từ ReturnBorrowModal.vue.
  async confirmReturn(maPhieuMuon, data = {}) {
    return (await this.api.post(`/${maPhieuMuon}/return`, data)).data;
  }

  // Ghi nhận mất hoặc hỏng theo mức độ do nhân viên nhập. Được gọi từ LossDamageModal.vue.
  async reportLossOrDamage(maPhieuMuon, data) {
    return (await this.api.post(`/${maPhieuMuon}/loss-damage`, data)).data;
  }
}

export default new BorrowService();

import createApiClient from "./api.service";

// Tập trung các lời gọi API về nhà xuất bản. Được dùng bởi PublisherFormModal.vue, ManagerBooksView.vue, ManagerPublishersView.vue, StaffBooksSearchView.vue.
class PublisherService {
  // Khởi tạo Axios client với tiền tố API dùng cho nhà xuất bản.
  constructor() {
    this.api = createApiClient("/publishers");
  }

  // Lấy danh sách nhà xuất bản. Được gọi từ ManagerBooksView.vue, ManagerPublishersView.vue, StaffBooksSearchView.vue.
  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Tạo nhà xuất bản từ dữ liệu đầu vào. Được gọi từ PublisherFormModal.vue.
  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  // Cập nhật nhà xuất bản theo dữ liệu được gửi. Được gọi từ PublisherFormModal.vue.
  async update(maNXB, data) {
    return (await this.api.put(`/${maNXB}`, data)).data;
  }

  // Đánh dấu xóa mềm nhà xuất bản. Được gọi từ ManagerPublishersView.vue.
  async softDelete(maNXB) {
    return (await this.api.delete(`/${maNXB}`)).data;
  }

  // Khôi phục nhà xuất bản đã xóa mềm. Được gọi từ ManagerPublishersView.vue.
  async restore(maNXB) {
    return (await this.api.post(`/${maNXB}/restore`)).data;
  }
}

export default new PublisherService();

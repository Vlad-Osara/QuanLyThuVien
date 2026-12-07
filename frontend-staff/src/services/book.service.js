import createApiClient from "./api.service";

// Tập trung các lời gọi API về danh mục sách. Được dùng bởi BookFormModal.vue, ManagerBooksView.vue, StaffBooksSearchView.vue.
class BookService {
  // Khởi tạo Axios client với tiền tố API dùng cho danh mục sách.
  constructor() {
    this.api = createApiClient("/books");
  }

  // Tìm sách theo bộ lọc và tham số phân trang. Được gọi từ ManagerBooksView.vue, StaffBooksSearchView.vue.
  async search(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Tạo sách từ dữ liệu đầu vào. Được gọi từ BookFormModal.vue. Truyền FormData để gửi kèm tệp.
  async create(formData) {
    return (await this.api.post("/", formData)).data;
  }

  // Cập nhật sách theo dữ liệu được gửi. Được gọi từ BookFormModal.vue. Truyền FormData để gửi kèm tệp.
  async update(maSach, formData) {
    return (await this.api.put(`/${maSach}`, formData)).data;
  }

  // Đánh dấu xóa mềm sách. Được gọi từ ManagerBooksView.vue.
  async softDelete(maSach) {
    return (await this.api.delete(`/${maSach}`)).data;
  }

  // Khôi phục sách đã xóa mềm. Được gọi từ ManagerBooksView.vue.
  async restore(maSach) {
    return (await this.api.post(`/${maSach}/restore`)).data;
  }
}

export default new BookService();

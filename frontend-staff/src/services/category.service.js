import createApiClient from "./api.service";

// Tập trung các lời gọi API về thể loại. Được dùng bởi CategoryFormModal.vue, ManagerBooksView.vue, ManagerCategoriesView.vue, StaffBooksSearchView.vue.
class CategoryService {
  // Khởi tạo Axios client với tiền tố API dùng cho thể loại.
  constructor() {
    this.api = createApiClient("/categories");
  }

  // Lấy danh sách thể loại. Được gọi từ ManagerBooksView.vue, ManagerCategoriesView.vue, StaffBooksSearchView.vue.
  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Tạo thể loại từ dữ liệu đầu vào. Được gọi từ CategoryFormModal.vue.
  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  // Cập nhật thể loại theo dữ liệu được gửi. Được gọi từ CategoryFormModal.vue.
  async update(maTheLoai, data) {
    return (await this.api.put(`/${maTheLoai}`, data)).data;
  }

  // Xóa thể loại. Được gọi từ ManagerCategoriesView.vue.
  async remove(maTheLoai) {
    return (await this.api.delete(`/${maTheLoai}`)).data;
  }
}

export default new CategoryService();

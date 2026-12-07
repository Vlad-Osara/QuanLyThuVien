import createApiClient from "./api.service";

// Tập trung các lời gọi API về danh mục sách. Được dùng bởi HomeView.vue.
class BookService {
  // Khởi tạo Axios client với tiền tố API dùng cho danh mục sách.
  constructor() {
    this.api = createApiClient("/books");
    this.pubApi = createApiClient("/publishers");
    this.catApi = createApiClient("/categories");
  }

  // Tìm sách theo bộ lọc và tham số phân trang. Được gọi từ HomeView.vue.
  async search(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Gọi endpoint chi tiết theo mã sách. HomeView hiện truyền dữ liệu từ kết quả tìm kiếm vào BookDetailModal.
  async getByCode(maSach) {
    return (await this.api.get(`/${maSach}`)).data;
  }

  // Lấy nhà xuất bản để điền bộ lọc sách. Được gọi từ HomeView.vue.
  async getPublishers() {
    return (await this.pubApi.get("/")).data;
  }

  // Lấy thể loại để điền bộ lọc sách. Được gọi từ HomeView.vue.
  async getCategories() {
    return (await this.catApi.get("/")).data;
  }
}

export default new BookService();

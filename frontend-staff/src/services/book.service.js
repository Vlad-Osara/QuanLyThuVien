import createApiClient from "./api.service";

class BookService {
  constructor() {
    this.api = createApiClient("/books");
  }

  async search(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async create(formData) {
    return (await this.api.post("/", formData)).data;
  }

  async update(maSach, formData) {
    return (await this.api.put(`/${maSach}`, formData)).data;
  }

  async softDelete(maSach) {
    return (await this.api.delete(`/${maSach}`)).data;
  }

  async restore(maSach) {
    return (await this.api.post(`/${maSach}/restore`)).data;
  }
}

export default new BookService();

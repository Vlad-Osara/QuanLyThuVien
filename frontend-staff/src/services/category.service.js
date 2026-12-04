import createApiClient from "./api.service";

class CategoryService {
  constructor() {
    this.api = createApiClient("/categories");
  }

  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  async update(maTheLoai, data) {
    return (await this.api.put(`/${maTheLoai}`, data)).data;
  }

  async remove(maTheLoai) {
    return (await this.api.delete(`/${maTheLoai}`)).data;
  }
}

export default new CategoryService();

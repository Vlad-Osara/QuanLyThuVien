import createApiClient from "./api.service";

class BookService {
  constructor() {
    this.api = createApiClient("/books");
    this.pubApi = createApiClient("/publishers");
    this.catApi = createApiClient("/categories");
  }

  async search(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async getByCode(maSach) {
    return (await this.api.get(`/${maSach}`)).data;
  }

  async getPublishers() {
    return (await this.pubApi.get("/")).data;
  }

  async getCategories() {
    return (await this.catApi.get("/")).data;
  }
}

export default new BookService();

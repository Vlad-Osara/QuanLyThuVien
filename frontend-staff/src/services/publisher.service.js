import createApiClient from "./api.service";

class PublisherService {
  constructor() {
    this.api = createApiClient("/publishers");
  }

  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  async update(maNXB, data) {
    return (await this.api.put(`/${maNXB}`, data)).data;
  }

  async softDelete(maNXB) {
    return (await this.api.delete(`/${maNXB}`)).data;
  }

  async restore(maNXB) {
    return (await this.api.post(`/${maNXB}/restore`)).data;
  }
}

export default new PublisherService();

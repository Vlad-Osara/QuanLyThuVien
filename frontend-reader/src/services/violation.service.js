import createApiClient from "./api.service";

class ViolationService {
  constructor() {
    this.api = createApiClient("/violations");
  }

  async getMyViolations(params = {}) {
    return (await this.api.get("/me", { params })).data;
  }

  async createPayosLink(maViPham) {
    return (await this.api.post(`/${maViPham}/payos-link`)).data;
  }
}

export default new ViolationService();

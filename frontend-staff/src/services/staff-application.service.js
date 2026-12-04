import createApiClient from "./api.service";

class StaffApplicationService {
  constructor() {
    this.api = createApiClient("/staff-applications");
  }

  async submit(data) {
    return (await this.api.post("/apply", data)).data;
  }

  async lookup(data) {
    return (await this.api.post("/lookup", data)).data;
  }

  async listAll(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async approve(maHoSo) {
    return (await this.api.post(`/${maHoSo}/approve`)).data;
  }

  async reject(maHoSo, data) {
    return (await this.api.post(`/${maHoSo}/reject`, data)).data;
  }
}

export default new StaffApplicationService();

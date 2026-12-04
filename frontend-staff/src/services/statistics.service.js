import createApiClient from "./api.service";

class StatisticsService {
  constructor() {
    this.api = createApiClient("/statistics");
  }

  async getOverview(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async exportExcel(params = {}) {
    const response = await this.api.get("/export", {
      params,
      responseType: "blob",
    });
    return response.data;
  }
}

export default new StatisticsService();

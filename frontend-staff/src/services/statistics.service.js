import createApiClient from "./api.service";

// Tập trung các lời gọi API về thống kê. Được dùng bởi ManagerStatisticsView.vue.
class StatisticsService {
  // Khởi tạo Axios client với tiền tố API dùng cho thống kê.
  constructor() {
    this.api = createApiClient("/statistics");
  }

  // Lấy số liệu tổng quan theo loại thống kê và khoảng thời gian. Được gọi từ ManagerStatisticsView.vue.
  async getOverview(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Xuất số liệu theo bộ lọc hiện hành thành tệp Excel. Được gọi từ ManagerStatisticsView.vue.
  async exportExcel(params = {}) {
    const response = await this.api.get("/export", {
      params,
      responseType: "blob",
    });
    return response.data;
  }
}

export default new StatisticsService();

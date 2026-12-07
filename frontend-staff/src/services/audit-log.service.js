import createApiClient from "./api.service";

// Tập trung các lời gọi API về nhật ký kiểm toán. Được dùng bởi AdminAuditLogsView.vue.
class AuditLogService {
  // Khởi tạo Axios client với tiền tố API dùng cho nhật ký kiểm toán.
  constructor() {
    this.api = createApiClient("/audit-logs");
  }

  // Lấy danh sách nhật ký kiểm toán. Được gọi từ AdminAuditLogsView.vue.
  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }
}

export default new AuditLogService();

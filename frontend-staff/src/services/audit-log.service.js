import createApiClient from "./api.service";

class AuditLogService {
  constructor() {
    this.api = createApiClient("/audit-logs");
  }

  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }
}

export default new AuditLogService();

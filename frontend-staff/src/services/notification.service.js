import createApiClient from "./api.service";

class NotificationService {
  constructor() {
    this.api = createApiClient("/notifications");
  }

  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async markAsRead(maThongBao) {
    return (await this.api.patch(`/${maThongBao}/read`)).data;
  }

  async markAllAsRead() {
    return (await this.api.patch("/read-all")).data;
  }
}

export default new NotificationService();

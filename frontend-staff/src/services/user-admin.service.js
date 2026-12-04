import createApiClient from "./api.service";

class UserAdminService {
  constructor() {
    this.api = createApiClient("/admin/users");
  }

  async listUsers(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async lockUser(targetId, reason) {
    return (await this.api.post(`/${targetId}/lock`, { LyDo: reason })).data;
  }

  async unlockUser(targetId, reason) {
    return (await this.api.post(`/${targetId}/unlock`, { LyDo: reason })).data;
  }

  async getReaderViolations(maDocGia) {
    return (await this.api.get(`/readers/${maDocGia}/violations`)).data;
  }

  async removeFromBlacklist(maDocGia, data) {
    return (await this.api.post(`/readers/${maDocGia}/unblacklist`, data)).data;
  }

  async softDeleteUser(targetId) {
    return (await this.api.delete(`/${targetId}`)).data;
  }

  async restoreUser(targetId) {
    return (await this.api.post(`/${targetId}/restore`)).data;
  }
}

export default new UserAdminService();

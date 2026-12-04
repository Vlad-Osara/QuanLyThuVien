import createApiClient from "./api.service";

class AuthService {
  constructor() {
    this.api = createApiClient("/auth");
  }

  async login(data) {
    return (await this.api.post("/staff/login", data)).data;
  }

  async logout() {
    return (await this.api.post("/logout")).data;
  }

  async requestPasswordReset(email) {
    return (await this.api.post("/password-reset/request", { Email: email, portal: "staff" })).data;
  }

  async confirmPasswordReset(data) {
    return (await this.api.post("/password-reset/confirm", { ...data, portal: "staff" })).data;
  }
}

export default new AuthService();

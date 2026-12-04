import createApiClient from "./api.service";

class AuthService {
  constructor() {
    this.api = createApiClient("/auth");
  }

  async register(data) {
    return (await this.api.post("/reader/register", data)).data;
  }

  async login(data) {
    return (await this.api.post("/reader/login", data)).data;
  }

  async loginWithGoogle(idToken) {
    return (await this.api.post("/reader/google", { idToken })).data;
  }

  async logout() {
    return (await this.api.post("/logout")).data;
  }

  async requestPasswordReset(email) {
    return (await this.api.post("/password-reset/request", { Email: email, portal: "reader" })).data;
  }

  async confirmPasswordReset(data) {
    return (await this.api.post("/password-reset/confirm", { ...data, portal: "reader" })).data;
  }
}

export default new AuthService();

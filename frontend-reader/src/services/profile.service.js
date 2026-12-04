import createApiClient from "./api.service";

class ProfileService {
  constructor() {
    this.api = createApiClient("/profile");
  }

  async get() {
    return (await this.api.get("/")).data;
  }

  async update(formData) {
    return (await this.api.put("/", formData)).data;
  }
}

export default new ProfileService();

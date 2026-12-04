import createApiClient from "./api.service";

class BorrowService {
  constructor() {
    this.api = createApiClient("/borrows");
  }

  async create(data) {
    return (await this.api.post("/", data)).data;
  }

  async getMyBorrows(params = {}) {
    return (await this.api.get("/me", { params })).data;
  }

  async cancel(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/cancel`)).data;
  }

  async extend(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/extend`)).data;
  }
}

export default new BorrowService();

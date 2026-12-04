import createApiClient from "./api.service";

class BorrowService {
  constructor() {
    this.api = createApiClient("/borrows");
  }

  async listAll(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  async approve(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/approve`)).data;
  }

  async reject(maPhieuMuon, data) {
    return (await this.api.post(`/${maPhieuMuon}/reject`, data)).data;
  }

  async deliver(maPhieuMuon) {
    return (await this.api.post(`/${maPhieuMuon}/deliver`)).data;
  }

  async confirmReturn(maPhieuMuon, data = {}) {
    return (await this.api.post(`/${maPhieuMuon}/return`, data)).data;
  }

  async reportLossOrDamage(maPhieuMuon, data) {
    return (await this.api.post(`/${maPhieuMuon}/loss-damage`, data)).data;
  }
}

export default new BorrowService();

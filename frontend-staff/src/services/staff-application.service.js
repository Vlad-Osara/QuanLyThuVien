import createApiClient from "./api.service";

// Tập trung các lời gọi API về hồ sơ ứng tuyển nhân viên. Được dùng bởi AdminStaffAppsView.vue, StaffAppStatusView.vue, StaffRegisterView.vue.
class StaffApplicationService {
  // Khởi tạo Axios client với tiền tố API dùng cho hồ sơ ứng tuyển nhân viên.
  constructor() {
    this.api = createApiClient("/staff-applications");
  }

  // Tiếp nhận hồ sơ ứng tuyển từ biểu mẫu. Được gọi từ StaffRegisterView.vue.
  async submit(data) {
    return (await this.api.post("/apply", data)).data;
  }

  // Tra cứu hồ sơ ứng tuyển theo thông tin đối chiếu. Được gọi từ StaffAppStatusView.vue.
  async lookup(data) {
    return (await this.api.post("/lookup", data)).data;
  }

  // Lấy danh sách nghiệp vụ theo bộ lọc được truyền vào. Được gọi từ AdminStaffAppsView.vue.
  async listAll(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Duyệt hồ sơ ứng tuyển và chuyển sang bước xử lý tiếp theo. Được gọi từ AdminStaffAppsView.vue.
  async approve(maHoSo) {
    return (await this.api.post(`/${maHoSo}/approve`)).data;
  }

  // Từ chối hồ sơ ứng tuyển và ghi lý do đi kèm. Được gọi từ AdminStaffAppsView.vue.
  async reject(maHoSo, data) {
    return (await this.api.post(`/${maHoSo}/reject`, data)).data;
  }
}

export default new StaffApplicationService();

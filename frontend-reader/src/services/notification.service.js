import createApiClient from "./api.service";

// Tập trung các lời gọi API về thông báo. Được dùng bởi ReaderHeader.vue, NotificationsView.vue.
class NotificationService {
  // Khởi tạo Axios client với tiền tố API dùng cho thông báo.
  constructor() {
    this.api = createApiClient("/notifications");
  }

  // Lấy danh sách thông báo. Được gọi từ ReaderHeader.vue, NotificationsView.vue.
  async list(params = {}) {
    return (await this.api.get("/", { params })).data;
  }

  // Đánh dấu thông báo theo mã cho người nhận hiện tại. Được gọi từ ReaderHeader.vue, NotificationsView.vue.
  async markAsRead(maThongBao) {
    return (await this.api.patch(`/${maThongBao}/read`)).data;
  }

  // Đánh dấu toàn bộ thông báo của người nhận là đã đọc. Được gọi từ ReaderHeader.vue, NotificationsView.vue.
  async markAllAsRead() {
    return (await this.api.patch("/read-all")).data;
  }
}

export default new NotificationService();

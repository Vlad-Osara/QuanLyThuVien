<!-- Màn hình Notifications được Vue Router hiển thị tại /notifications. -->
<template>
  <div class="lib-card p-4">
    <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Hộp thư hệ thống</div>
        <h4 class="fw-bold mb-0">Thông báo của bạn</h4>
      </div>
      <button v-if="unreadCount > 0" class="btn lib-btn-outline btn-sm" @click="markAll">
        <i class="fa-solid fa-check-double me-1"></i> Đánh dấu tất cả đã đọc
      </button>
    </div>

    <div v-if="loading" class="text-center py-4 text-primary">
      <i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải thông báo...
    </div>
    <div v-else-if="items.length === 0" class="text-center py-5 text-muted">
      Chưa có thông báo nào.
    </div>
    <div v-else class="list-group list-group-flush">
      <div
        v-for="item in items"
        :key="item.MaThongBao"
        class="list-group-item py-3 d-flex justify-content-between align-items-start gap-3"
        :class="{ 'bg-primary bg-opacity-10 rounded-3 mb-2': !item.DaDoc }"
      >
        <div>
          <div class="d-flex align-items-center gap-2">
            <span class="fw-bold text-dark">{{ item.TieuDe }}</span>
            <span v-if="!item.DaDoc" class="badge bg-primary">Chưa đọc</span>
          </div>
          <p class="small text-muted mb-1 mt-1">{{ item.NoiDung }}</p>
          <div class="text-secondary" style="font-size: 0.78rem;">
            {{ new Date(item.ThoiGian).toLocaleString("vi-VN") }}
          </div>
        </div>
        <div class="d-flex gap-2">
          <button v-if="!item.DaDoc" class="btn btn-light border btn-sm" @click="markOne(item)">
            Đánh dấu đã đọc
          </button>
          <router-link
            v-if="item.ThamChieuTonTai && item.MaThamChieu?.startsWith('VP-')"
            to="/violations"
            class="btn lib-btn-primary btn-sm"
          >
            Xem vi phạm
          </router-link>
          <router-link
            v-else-if="item.ThamChieuTonTai && item.MaThamChieu?.startsWith('PM-')"
            to="/profile"
            class="btn lib-btn-primary btn-sm"
          >
            Xem phiếu mượn
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import notificationService from "@/services/notification.service";
import { useAuthStore } from "@/stores/auth.store";

const authStore = useAuthStore();
const items = ref([]);
const unreadCount = ref(0);
const loading = ref(false);

// Tải danh sách thông báo theo trang đang xem. Dùng trong NotificationsView.
async function fetchList() {
  loading.value = true;
  try {
    const res = await notificationService.list({ page: 1, limit: 30 });
    items.value = res.items || [];
    unreadCount.value = res.unreadCount || 0;
    authStore.setUnreadCount(unreadCount.value);
  } finally {
    loading.value = false;
  }
}

// Đánh dấu thông báo được chọn là đã đọc. Dùng trong NotificationsView.
async function markOne(item) {
  await notificationService.markAsRead(item.MaThongBao);
  item.DaDoc = true;
  unreadCount.value = Math.max(0, unreadCount.value - 1);
  authStore.setUnreadCount(unreadCount.value);
}

// Đánh dấu mọi thông báo của tài khoản là đã đọc. Dùng trong NotificationsView.
async function markAll() {
  await notificationService.markAllAsRead();
  items.value = items.value.map((i) => ({ ...i, DaDoc: true }));
  unreadCount.value = 0;
  authStore.setUnreadCount(0);
}

// Khởi tạo màn hình khi Vue mount component. Tải danh sách thông báo theo trang đang xem.
onMounted(fetchList);
</script>

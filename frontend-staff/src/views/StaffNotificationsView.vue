<!-- Màn hình StaffNotifications được Vue Router hiển thị tại /notifications. -->
<template>
  <div class="lib-card p-4">
    <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
      <h4 class="fw-bold mb-0">Thông báo hệ thống</h4>
      <button v-if="unreadCount > 0" class="btn lib-btn-outline btn-sm" @click="markAll">
        Đánh dấu tất cả đã đọc
      </button>
    </div>
    <div v-if="items.length === 0" class="text-center py-4 text-muted">Chưa có thông báo nào.</div>
    <div v-else class="list-group list-group-flush">
      <div
        v-for="item in items"
        :key="item.MaThongBao"
        class="list-group-item py-3 d-flex justify-content-between align-items-start gap-3"
        :class="{ 'bg-primary bg-opacity-10': !item.DaDoc }"
      >
        <div>
          <div class="fw-bold">{{ item.TieuDe }}</div>
          <div class="small text-muted">{{ item.NoiDung }}</div>
          <small class="text-secondary">{{ new Date(item.ThoiGian).toLocaleString("vi-VN") }}</small>
        </div>
        <button v-if="!item.DaDoc" class="btn btn-light border btn-sm" @click="markOne(item)">Đã đọc</button>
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

// Tải danh sách thông báo khi mở trang. Dùng trong StaffNotificationsView.
async function load() {
  const res = await notificationService.list({ page: 1, limit: 30 });
  items.value = res.items || [];
  unreadCount.value = res.unreadCount || 0;
  authStore.setUnreadCount(unreadCount.value);
}

// Đánh dấu thông báo được chọn là đã đọc. Dùng trong StaffNotificationsView.
async function markOne(item) {
  await notificationService.markAsRead(item.MaThongBao);
  item.DaDoc = true;
  unreadCount.value = Math.max(0, unreadCount.value - 1);
  authStore.setUnreadCount(unreadCount.value);
}

// Đánh dấu mọi thông báo của tài khoản là đã đọc. Dùng trong StaffNotificationsView.
async function markAll() {
  await notificationService.markAllAsRead();
  items.value = items.value.map((i) => ({ ...i, DaDoc: true }));
  unreadCount.value = 0;
  authStore.setUnreadCount(0);
}

// Khởi tạo màn hình khi Vue mount component. Tải danh sách thông báo khi mở trang.
onMounted(load);
</script>

<!-- Thanh điều hướng, phiên và thông báo dùng trong bố cục cổng độc giả. -->
<template>
  <header class="sticky-top">
    <div class="lib-topbar py-2">
      <div class="container d-flex justify-content-between align-items-center">
        <div class="d-flex align-items-center gap-2 fw-bold">
          <i class="fa-solid fa-landmark text-info"></i>
          <span>LIBRARY BOOK MANAGEMENT SYSTEM</span>
        </div>
        <div class="small text-light opacity-75 d-none d-md-block">
          Cổng Tra cứu &amp; Đăng ký Mượn sách Trực tuyến
        </div>
      </div>
    </div>

    <nav class="lib-navbar py-2">
      <div
        class="container d-flex flex-wrap align-items-center justify-content-between gap-2"
      >
        <router-link
          to="/"
          class="d-flex align-items-center gap-2 text-decoration-none"
        >
          <span
            class="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style="
              width: 38px;
              height: 38px;
              background: linear-gradient(135deg, #1d4ed8, #0284c7);
            "
          >
            <i class="fa-solid fa-book-open-reader"></i>
          </span>
          <span class="fw-bold text-primary-emphasis d-none d-sm-inline"
            >Thư viện Đại học Cần Thơ</span
          >
        </router-link>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <router-link to="/" class="lib-nav-pill" exact-active-class="active">
            <i class="fa-solid fa-magnifying-glass"></i>
            <span>Tra cứu sách</span>
          </router-link>

          <template v-if="authStore.isAuthenticated">
            <router-link
              to="/profile"
              class="lib-nav-pill"
              active-class="active"
            >
              <i class="fa-solid fa-id-card"></i>
              <span>Hồ sơ &amp; Phiếu mượn</span>
            </router-link>

            <router-link
              to="/violations"
              class="lib-nav-pill"
              active-class="active"
            >
              <i class="fa-solid fa-triangle-exclamation"></i>
              <span>Vi phạm của tôi</span>
            </router-link>

            <!-- Dropdown Thông báo (Hình 46) -->
            <div class="dropdown">
              <button
                class="btn btn-light border border-primary-subtle position-relative rounded-3 px-2 py-1"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                @click="loadNotifications"
              >
                <i class="fa-regular fa-bell text-primary"></i>
                <span
                  v-if="authStore.unreadCount > 0"
                  class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                >
                  {{
                    authStore.unreadCount > 99 ? "99+" : authStore.unreadCount
                  }}
                </span>
              </button>
              <div
                class="dropdown-menu dropdown-menu-end p-0 shadow-lg border-primary-subtle"
                style="width: 350px; max-height: 430px; overflow-y: auto"
              >
                <div
                  class="d-flex justify-content-between align-items-center px-3 py-2 bg-primary-subtle border-bottom"
                >
                  <strong class="text-primary-emphasis small"
                    >Thông báo ({{ authStore.unreadCount }} chưa đọc)</strong
                  >
                  <button
                    v-if="authStore.unreadCount > 0"
                    class="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                    @click="markAllRead"
                  >
                    Đánh dấu đã đọc
                  </button>
                </div>
                <div
                  v-if="loadingNotif"
                  class="p-3 text-center text-muted small"
                >
                  <i class="fa-solid fa-spinner fa-spin me-1"></i> Đang tải...
                </div>
                <div
                  v-else-if="notifications.length === 0"
                  class="p-3 text-center text-muted small"
                >
                  Chưa có thông báo nào.
                </div>
                <div v-else class="list-group list-group-flush">
                  <button
                    v-for="item in notifications"
                    :key="item.MaThongBao"
                    type="button"
                    class="list-group-item list-group-item-action text-start py-2 px-3"
                    :class="{ 'bg-primary bg-opacity-10': !item.DaDoc }"
                    @click="openNotification(item)"
                  >
                    <div
                      class="d-flex justify-content-between align-items-start gap-2"
                    >
                      <span class="fw-semibold small text-dark">{{
                        item.TieuDe
                      }}</span>
                      <span
                        v-if="!item.DaDoc"
                        class="badge bg-primary rounded-pill"
                        style="font-size: 9px"
                        >Mới</span
                      >
                    </div>
                    <div
                      class="small text-muted mt-1"
                      style="font-size: 0.78rem"
                    >
                      {{ item.NoiDung }}
                    </div>
                    <div class="text-secondary mt-1" style="font-size: 0.7rem">
                      {{ formatDateTime(item.ThoiGian) }}
                    </div>
                  </button>
                </div>
                <div class="p-2 text-center border-top bg-light">
                  <router-link
                    to="/notifications"
                    class="small fw-semibold text-decoration-none"
                  >
                    Xem tất cả thông báo
                  </router-link>
                </div>
              </div>
            </div>

            <!-- Menu Tài khoản -->
            <div class="dropdown">
              <button
                class="btn lib-btn-outline btn-sm dropdown-toggle d-flex align-items-center gap-2 rounded-3 py-1 px-2"
                type="button"
                data-bs-toggle="dropdown"
              >
                <img
                  v-if="authStore.user?.AnhDaiDien"
                  :src="authStore.user.AnhDaiDien"
                  alt="Avatar"
                  class="rounded-circle object-fit-cover"
                  width="26"
                  height="26"
                />
                <i v-else class="fa-solid fa-circle-user text-primary"></i>
                <span class="fw-semibold">{{ fullName }}</span>
                <span class="badge bg-primary text-white">ĐỘC GIẢ</span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow-sm">
                <li class="px-3 py-1 small text-muted">
                  Mã thẻ: <strong>{{ authStore.user?.MaDocGia }}</strong>
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <router-link to="/profile" class="dropdown-item">
                    <i class="fa-regular fa-user me-2 text-primary"></i>Hồ sơ cá
                    nhân &amp; Phiếu mượn
                  </router-link>
                </li>
                <li>
                  <router-link to="/violations" class="dropdown-item">
                    <i class="fa-solid fa-receipt me-2 text-primary"></i>Vi phạm
                    &amp; Thanh toán
                  </router-link>
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <button
                    class="dropdown-item text-danger"
                    @click="handleLogout"
                  >
                    <i class="fa-solid fa-right-from-bracket me-2"></i>Đăng xuất
                  </button>
                </li>
              </ul>
            </div>
          </template>

          <template v-else>
            <router-link to="/login" class="btn lib-btn-outline btn-sm px-3">
              <i class="fa-solid fa-right-to-bracket me-1"></i> Đăng nhập
            </router-link>
            <router-link to="/register" class="btn lib-btn-primary btn-sm px-3">
              <i class="fa-solid fa-user-plus me-1"></i> Đăng ký
            </router-link>
          </template>
        </div>
      </div>
    </nav>
  </header>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import authService from "@/services/auth.service";
import notificationService from "@/services/notification.service";

const authStore = useAuthStore();
const router = useRouter();
const notifications = ref([]);
const loadingNotif = ref(false);

// Lấy họ tên để hiển thị thông tin người dùng. Dùng trong ReaderHeader.
const fullName = computed(() => {
  if (!authStore.user) return "";
  return `${authStore.user.HoLot || ""} ${authStore.user.Ten || ""}`.trim();
});

// Tải danh sách hoặc số thông báo chưa đọc cho thanh điều hướng. Dùng trong ReaderHeader.
async function loadNotifications() {
  if (!authStore.isAuthenticated) return;
  loadingNotif.value = true;
  try {
    const res = await notificationService.list({ page: 1, limit: 8 });
    notifications.value = res.items || [];
    authStore.setUnreadCount(res.unreadCount || 0);
  } catch {
    // ignore
  } finally {
    loadingNotif.value = false;
  }
}

// Đánh dấu tất cả là đã đọc từ thanh điều hướng. Dùng trong ReaderHeader.
async function markAllRead() {
  try {
    await notificationService.markAllAsRead();
    notifications.value = notifications.value.map((n) => ({
      ...n,
      DaDoc: true,
    }));
    authStore.setUnreadCount(0);
  } catch {
    // ignore
  }
}

// Mở mục thông báo được chọn và xử lý trạng thái đã đọc. Dùng trong ReaderHeader.
async function openNotification(item) {
  if (!item.DaDoc) {
    try {
      await notificationService.markAsRead(item.MaThongBao);
      item.DaDoc = true;
      authStore.setUnreadCount(Math.max(0, authStore.unreadCount - 1));
    } catch {
      // ignore
    }
  }
  if (item.ThamChieuTonTai && item.MaThamChieu) {
    if (item.MaThamChieu.startsWith("VP-")) {
      router.push("/violations");
    } else if (item.MaThamChieu.startsWith("PM-")) {
      router.push("/profile");
    }
  }
}

// Gọi luồng đăng xuất và điều hướng khỏi phiên hiện tại. Dùng trong ReaderHeader.
async function handleLogout() {
  try {
    await authService.logout();
  } catch {
    // Theo đặc tả Bảng 8: vẫn xóa token cục bộ nếu mất kết nối
  } finally {
    authStore.clearSession();
    router.push("/login");
  }
}

// Định dạng ngày giờ để hiển thị trên giao diện. Dùng trong ReaderHeader.
function formatDateTime(val) {
  if (!val) return "";
  return new Date(val).toLocaleString("vi-VN");
}

// Cập nhật thông báo khi trạng thái đăng nhập thay đổi.
watch(
  () => authStore.isAuthenticated,
  (loggedIn) => {
    if (loggedIn) loadNotifications();
  },
);

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  if (authStore.isAuthenticated) loadNotifications();
});
</script>

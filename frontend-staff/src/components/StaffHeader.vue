<!-- Thanh điều hướng, phiên và thông báo dùng trong bố cục cổng nhân viên. -->
<template>
  <header class="sticky-top">
    <div class="lib-topbar py-2">
      <div class="container d-flex justify-content-between align-items-center">
        <div class="d-flex align-items-center gap-2 fw-bold">
          <i class="fa-solid fa-landmark text-info"></i>
          <span>LIBRARY BOOK MANAGEMENT SYSTEM</span>
        </div>
        <div class="small text-light opacity-75 d-none d-md-block">
          Cổng Nghiệp vụ Thủ thư &amp; Quản trị Hệ thống
        </div>
      </div>
    </div>

    <nav class="lib-navbar py-2">
      <div class="container d-flex flex-wrap align-items-center justify-content-between gap-2">
        <router-link :to="authStore.isAuthenticated ? (authStore.isAdmin ? '/admin/users' : '/manager/borrows') : '/login'" class="d-flex align-items-center gap-2 text-decoration-none">
          <span
            class="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style="width: 38px; height: 38px; background: linear-gradient(135deg, #0b2247, #2563eb);"
          >
            <i class="fa-solid fa-shield-halved"></i>
          </span>
          <span class="fw-bold text-primary-emphasis d-none d-sm-inline">Cổng Nhân Viên</span>
        </router-link>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <router-link to="/books" class="lib-nav-pill" active-class="active">
            <i class="fa-solid fa-magnifying-glass"></i>
            <span>Tra cứu sách</span>
          </router-link>

          <template v-if="authStore.isAuthenticated">
            <router-link to="/profile" class="lib-nav-pill" active-class="active">
              <i class="fa-regular fa-id-badge"></i>
              <span>Hồ sơ cá nhân</span>
            </router-link>

            <!-- Dropdown Nghiệp vụ thủ thư -->
            <div class="dropdown">
              <button
                class="lib-nav-pill dropdown-toggle"
                :class="{ active: route.path.startsWith('/manager/') }"
                type="button"
                data-bs-toggle="dropdown"
              >
                <i class="fa-solid fa-briefcase"></i>
                <span>Nghiệp vụ thủ thư</span>
              </button>
              <ul class="dropdown-menu shadow-sm border-primary-subtle">
                <li>
                  <router-link to="/manager/borrows" class="dropdown-item">
                    <i class="fa-solid fa-clipboard-check me-2 text-primary"></i>Duyệt mượn &amp; trả sách
                  </router-link>
                </li>
                <li>
                  <router-link to="/manager/books" class="dropdown-item">
                    <i class="fa-solid fa-book me-2 text-primary"></i>Quản lý kho sách
                  </router-link>
                </li>
                <li>
                  <router-link to="/manager/publishers" class="dropdown-item">
                    <i class="fa-solid fa-building me-2 text-primary"></i>Quản lý nhà xuất bản
                  </router-link>
                </li>
                <li>
                  <router-link to="/manager/categories" class="dropdown-item">
                    <i class="fa-solid fa-tags me-2 text-primary"></i>Quản lý thể loại
                  </router-link>
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <router-link to="/manager/statistics" class="dropdown-item">
                    <i class="fa-solid fa-chart-column me-2 text-primary"></i>Thống kê &amp; Xuất Excel
                  </router-link>
                </li>
              </ul>
            </div>

            <!-- Dropdown Quản trị người dùng (chỉ ADMIN) -->
            <div v-if="authStore.isAdmin" class="dropdown">
              <button
                class="lib-nav-pill dropdown-toggle"
                :class="{ active: route.path.startsWith('/admin/') }"
                type="button"
                data-bs-toggle="dropdown"
              >
                <i class="fa-solid fa-users-gear"></i>
                <span>Quản trị người dùng</span>
              </button>
              <ul class="dropdown-menu shadow-sm border-primary-subtle">
                <li>
                  <router-link to="/admin/users" class="dropdown-item">
                    <i class="fa-solid fa-user-lock me-2 text-primary"></i>Quản lý tài khoản &amp; Danh sách đen
                  </router-link>
                </li>
                <li>
                  <router-link to="/admin/staff-applications" class="dropdown-item">
                    <i class="fa-solid fa-user-check me-2 text-primary"></i>Duyệt hồ sơ nhân viên
                  </router-link>
                </li>
                <li>
                  <router-link to="/admin/audit-logs" class="dropdown-item">
                    <i class="fa-solid fa-clock-rotate-left me-2 text-primary"></i>Nhật ký hệ thống
                  </router-link>
                </li>
              </ul>
            </div>

            <!-- Thông báo -->
            <div class="dropdown">
              <button
                class="btn btn-light border border-primary-subtle position-relative rounded-3 px-2 py-1"
                type="button"
                data-bs-toggle="dropdown"
                @click="loadNotifications"
              >
                <i class="fa-regular fa-bell text-primary"></i>
                <span
                  v-if="authStore.unreadCount > 0"
                  class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                >
                  {{ authStore.unreadCount > 99 ? "99+" : authStore.unreadCount }}
                </span>
              </button>
              <div class="dropdown-menu dropdown-menu-end p-0 shadow-lg border-primary-subtle" style="width: 340px; max-height: 410px; overflow-y: auto;">
                <div class="d-flex justify-content-between align-items-center px-3 py-2 bg-primary-subtle border-bottom">
                  <strong class="text-primary-emphasis small">Thông báo ({{ authStore.unreadCount }})</strong>
                  <button
                    v-if="authStore.unreadCount > 0"
                    class="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                    @click="markAllRead"
                  >
                    Đánh dấu đã đọc
                  </button>
                </div>
                <div v-if="notifications.length === 0" class="p-3 text-center text-muted small">
                  Chưa có thông báo nào.
                </div>
                <div v-else class="list-group list-group-flush">
                  <button
                    v-for="item in notifications"
                    :key="item.MaThongBao"
                    class="list-group-item list-group-item-action text-start py-2 px-3"
                    :class="{ 'bg-primary bg-opacity-10': !item.DaDoc }"
                    @click="openNotif(item)"
                  >
                    <div class="fw-semibold small text-dark">{{ item.TieuDe }}</div>
                    <div class="small text-muted">{{ item.NoiDung }}</div>
                    <div class="text-secondary mt-1" style="font-size: 0.7rem;">
                      {{ new Date(item.ThoiGian).toLocaleString("vi-VN") }}
                    </div>
                  </button>
                </div>
                <div class="p-2 text-center border-top bg-light">
                  <router-link to="/notifications" class="small fw-semibold text-decoration-none">
                    Xem tất cả
                  </router-link>
                </div>
              </div>
            </div>

            <!-- Hồ sơ nhân viên -->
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
                <i v-else class="fa-solid fa-user-tie text-primary"></i>
                <span class="fw-semibold">{{ authStore.user?.HoTen }}</span>
                <span
                  class="badge"
                  :class="authStore.isAdmin ? 'bg-danger text-white' : 'bg-primary text-white'"
                >
                  {{ authStore.isAdmin ? "QUẢN TRỊ VIÊN" : "THỦ THƯ" }}
                </span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow-sm">
                <li class="px-3 py-1 small text-muted">Mã NV: <strong>{{ authStore.user?.MaNV }}</strong></li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <router-link to="/profile" class="dropdown-item">
                    <i class="fa-regular fa-user me-2 text-primary"></i>Hồ sơ cá nhân
                  </router-link>
                </li>
                <li>
                  <a :href="readerPortalUrl" target="_blank" class="dropdown-item">
                    <i class="fa-solid fa-book-open-reader me-2 text-primary"></i>Cổng độc giả
                  </a>
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <button class="dropdown-item text-danger" @click="handleLogout">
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
            <router-link to="/staff-register" class="btn lib-btn-primary btn-sm px-3">
              <i class="fa-solid fa-user-plus me-1"></i> Đăng ký
            </router-link>
            <a :href="readerPortalUrl" target="_blank" class="btn btn-outline-secondary btn-sm px-2">
              <i class="fa-solid fa-book-reader me-1"></i> Cổng độc giả
            </a>
          </template>
        </div>
      </div>
    </nav>
  </header>
</template>

<script setup>
import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import authService from "@/services/auth.service";
import notificationService from "@/services/notification.service";

const authStore = useAuthStore();
const route = useRoute();
const router = useRouter();
const notifications = ref([]);
const readerPortalUrl = import.meta.env.VITE_READER_PORTAL_URL || "http://localhost:3001";

// Tải danh sách hoặc số thông báo chưa đọc cho thanh điều hướng. Dùng trong StaffHeader.
async function loadNotifications() {
  if (!authStore.isAuthenticated) return;
  try {
    const res = await notificationService.list({ page: 1, limit: 8 });
    notifications.value = res.items || [];
    authStore.setUnreadCount(res.unreadCount || 0);
  } catch {
    // ignore
  }
}

// Đánh dấu tất cả là đã đọc từ thanh điều hướng. Dùng trong StaffHeader.
async function markAllRead() {
  await notificationService.markAllAsRead();
  notifications.value = notifications.value.map((n) => ({ ...n, DaDoc: true }));
  authStore.setUnreadCount(0);
}

// Mở mục thông báo được chọn và xử lý trạng thái đã đọc. Dùng trong StaffHeader.
async function openNotif(item) {
  if (!item.DaDoc) {
    await notificationService.markAsRead(item.MaThongBao);
    item.DaDoc = true;
    authStore.setUnreadCount(Math.max(0, authStore.unreadCount - 1));
  }
  if (item.ThamChieuTonTai && item.MaThamChieu) {
    if (item.MaThamChieu.startsWith("PM-")) router.push("/manager/borrows");
    else if (item.MaThamChieu.startsWith("HS-") && authStore.isAdmin) router.push("/admin/staff-applications");
  }
}

// Gọi luồng đăng xuất và điều hướng khỏi phiên hiện tại. Dùng trong StaffHeader.
async function handleLogout() {
  try {
    await authService.logout();
  } catch {
    // ignore
  } finally {
    authStore.clearSession();
    router.push("/login");
  }
}

// Cập nhật thông báo khi trạng thái đăng nhập thay đổi.
watch(() => authStore.isAuthenticated, (v) => {
  if (v) loadNotifications();
});

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  if (authStore.isAuthenticated) loadNotifications();
});
</script>

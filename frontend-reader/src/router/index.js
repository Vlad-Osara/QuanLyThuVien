import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import HomeView from "@/views/HomeView.vue";

// Truyền danh sách ánh xạ URL sang màn hình cho Vue Router.
const routes = [
  {
    // Khớp URL /.
    path: "/",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "home",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: HomeView,
  },
  {
    // Khớp URL /login.
    path: "/login",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "login",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/LoginView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /register.
    path: "/register",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "register",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/RegisterView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /forgot-password.
    path: "/forgot-password",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "forgot-password",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ForgotPasswordView.vue"),
  },
  {
    // Khớp URL /profile.
    path: "/profile",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "profile",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ProfileView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /violations.
    path: "/violations",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "violations",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ViolationsView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /notifications.
    path: "/notifications",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "notifications",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/NotificationsView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /:pathMatch(.*)* khi không còn route nào khớp.
    path: "/:pathMatch(.*)*",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "notfound",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/NotFoundView.vue"),
  },
];

const router = createRouter({
  // Dùng lịch sử trình duyệt cho URL của Vue Router.
  history: createWebHistory(import.meta.env.BASE_URL),
  // Đăng ký danh sách màn hình, chuyển hướng và trang dự phòng.
  routes,
  // Đặt lại vị trí cuộn sau khi Vue Router đổi trang.
  scrollBehavior() {
    return { top: 0 };
  },
});

// Kiểm tra điều kiện của route trước khi Vue Router cho phép điều hướng.
router.beforeEach((to) => {
  const authStore = useAuthStore();
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: "login", query: { redirect: to.fullPath } };
  }
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return { name: "home" };
  }
  return true;
});

export default router;

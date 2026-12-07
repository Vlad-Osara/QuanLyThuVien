import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";

// Truyền danh sách ánh xạ URL sang màn hình cho Vue Router.
const routes = [
  {
    // Khớp URL /.
    path: "/",
    // Đích chuyển hướng khi URL khớp route này.
    redirect: () => {
      const authStore = useAuthStore();
      if (!authStore.isAuthenticated) return "/login";
      return authStore.isAdmin ? "/admin/users" : "/manager/borrows";
    },
  },
  {
    // Khớp URL /login.
    path: "/login",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.login",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffLoginView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /staff-register.
    path: "/staff-register",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.register",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffRegisterView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /staff-application-status.
    path: "/staff-application-status",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.app-status",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffAppStatusView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /forgot-password.
    path: "/forgot-password",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.forgot-password",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffForgotPasswordView.vue"),
    // Chỉ mở màn hình này cho khách chưa đăng nhập.
    meta: { guestOnly: true },
  },
  {
    // Khớp URL /books.
    path: "/books",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.books-search",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffBooksSearchView.vue"),
  },
  {
    // Khớp URL /profile.
    path: "/profile",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.profile",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffProfileView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /notifications.
    path: "/notifications",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "staff.notifications",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/StaffNotificationsView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /manager/borrows.
    path: "/manager/borrows",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "manager.borrows",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ManagerBorrowsView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /manager/books.
    path: "/manager/books",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "manager.books",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ManagerBooksView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /manager/publishers.
    path: "/manager/publishers",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "manager.publishers",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ManagerPublishersView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /manager/categories.
    path: "/manager/categories",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "manager.categories",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ManagerCategoriesView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /manager/statistics.
    path: "/manager/statistics",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "manager.statistics",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/ManagerStatisticsView.vue"),
    // Phiên đăng nhập bắt buộc.
    meta: { requiresAuth: true },
  },
  {
    // Khớp URL /admin/users.
    path: "/admin/users",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "admin.users",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/AdminUsersView.vue"),
    // Phiên đăng nhập bắt buộc, cần vai trò quản trị.
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    // Khớp URL /admin/staff-applications.
    path: "/admin/staff-applications",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "admin.staff-applications",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/AdminStaffAppsView.vue"),
    // Phiên đăng nhập bắt buộc, cần vai trò quản trị.
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    // Khớp URL /admin/audit-logs.
    path: "/admin/audit-logs",
    // Tên route dùng cho điều hướng bằng đối tượng.
    name: "admin.audit-logs",
    // Component hiển thị khi khớp route. Import động được tải khi cần.
    component: () => import("@/views/AdminAuditLogsView.vue"),
    // Phiên đăng nhập bắt buộc, cần vai trò quản trị.
    meta: { requiresAuth: true, requiresAdmin: true },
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
    return { name: "staff.login", query: { redirect: to.fullPath } };
  }
  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    return { name: "manager.borrows" };
  }
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.isAdmin ? { name: "admin.users" } : { name: "manager.borrows" };
  }
  return true;
});

export default router;

import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";

const routes = [
  {
    path: "/",
    redirect: () => {
      const authStore = useAuthStore();
      if (!authStore.isAuthenticated) return "/login";
      return authStore.isAdmin ? "/admin/users" : "/manager/borrows";
    },
  },
  {
    path: "/login",
    name: "staff.login",
    component: () => import("@/views/StaffLoginView.vue"),
    meta: { guestOnly: true },
  },
  {
    path: "/staff-register",
    name: "staff.register",
    component: () => import("@/views/StaffRegisterView.vue"),
    meta: { guestOnly: true },
  },
  {
    path: "/staff-application-status",
    name: "staff.app-status",
    component: () => import("@/views/StaffAppStatusView.vue"),
    meta: { guestOnly: true },
  },
  {
    path: "/forgot-password",
    name: "staff.forgot-password",
    component: () => import("@/views/StaffForgotPasswordView.vue"),
    meta: { guestOnly: true },
  },
  {
    path: "/books",
    name: "staff.books-search",
    component: () => import("@/views/StaffBooksSearchView.vue"),
  },
  {
    path: "/profile",
    name: "staff.profile",
    component: () => import("@/views/StaffProfileView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/notifications",
    name: "staff.notifications",
    component: () => import("@/views/StaffNotificationsView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/manager/borrows",
    name: "manager.borrows",
    component: () => import("@/views/ManagerBorrowsView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/manager/books",
    name: "manager.books",
    component: () => import("@/views/ManagerBooksView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/manager/publishers",
    name: "manager.publishers",
    component: () => import("@/views/ManagerPublishersView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/manager/categories",
    name: "manager.categories",
    component: () => import("@/views/ManagerCategoriesView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/manager/statistics",
    name: "manager.statistics",
    component: () => import("@/views/ManagerStatisticsView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/admin/users",
    name: "admin.users",
    component: () => import("@/views/AdminUsersView.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/admin/staff-applications",
    name: "admin.staff-applications",
    component: () => import("@/views/AdminStaffAppsView.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/admin/audit-logs",
    name: "admin.audit-logs",
    component: () => import("@/views/AdminAuditLogsView.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/:pathMatch(.*)*",
    name: "notfound",
    component: () => import("@/views/NotFoundView.vue"),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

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

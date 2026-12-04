import { defineStore } from "pinia";

const TOKEN_KEY = "staff_token";
const USER_KEY = "staff_user";

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore("staffAuth", {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || "",
    user: loadUser(),
    unreadCount: 0,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token && state.user),
    isAdmin: (state) => state.user?.ChucVu === "ADMIN" || state.user?.VaiTro === "ADMIN",
  },
  actions: {
    setSession(token, user) {
      this.token = token;
      this.user = user;
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    updateUser(user) {
      this.user = user;
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    setUnreadCount(count) {
      this.unreadCount = Number(count) || 0;
    },
    clearSession() {
      this.token = "";
      this.user = null;
      this.unreadCount = 0;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },
  },
});

import axios from "axios";
import { useAuthStore } from "@/stores/auth.store";

const BASE_API = import.meta.env.VITE_API_BASE_URL || "/api";

export default (resourcePath = "") => {
  const instance = axios.create({
    baseURL: `${BASE_API}${resourcePath}`,
    timeout: 25000,
    headers: {
      Accept: "application/json",
    },
  });

  instance.interceptors.request.use((config) => {
    const authStore = useAuthStore();
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`;
    }
    if (!(config.data instanceof FormData) && !config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const authStore = useAuthStore();
      if (error.response?.status === 401 && authStore.token) {
        authStore.clearSession();
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

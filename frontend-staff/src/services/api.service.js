import axios from "axios";
import { useAuthStore } from "@/stores/auth.store";

// Xác định đầu API dùng chung cho các service Axios của cổng này.
const BASE_API = import.meta.env.VITE_API_BASE_URL || "/api";

// Tạo Axios client cho từng nhóm endpoint, dùng chung cách gắn token và xử lý phiên.
export default (resourcePath = "") => {
  const instance = axios.create({
    // Ghép URL API gốc với tiền tố tài nguyên của service.
    baseURL: `${BASE_API}${resourcePath}`,
    // Thời gian tối đa Axios chờ phản hồi, tính bằng mili giây.
    timeout: 25000,
    headers: {
      // Yêu cầu API ưu tiên phản hồi JSON.
      Accept: "application/json",
    },
  });

  // Gắn token từ Pinia và chọn header JSON cho dữ liệu thông thường. FormData để trình duyệt tự đặt boundary.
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

  // Trả phản hồi cho service và xóa phiên khi API trả 401 trong lúc có token.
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

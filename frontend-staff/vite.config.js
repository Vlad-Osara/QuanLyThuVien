import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  // Nạp plugin Vue để Vite biên dịch component .vue.
  plugins: [vue()],
  // Thiết lập cách Vite phân giải đường dẫn import.
  resolve: {
    // Đăng ký các bí danh dùng trong import của frontend.
    alias: {
      // Cho phép import từ @/ thay cho đường dẫn tương đối đến src.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    // Cổng phục vụ Vite cho cổng tương ứng khi phát triển.
    port: 3002,
    // Chuyển yêu cầu API cùng origin sang backend trong môi trường phát triển.
    proxy: {
      // Chỉ chuyển tiếp yêu cầu có tiền tố /api.
      "/api": {
        // Địa chỉ API Express nhận yêu cầu được proxy chuyển tiếp.
        target: "http://localhost:3000",
        // Đổi header Host của yêu cầu proxy theo đích backend.
        changeOrigin: true,
      },
    },
  },
});

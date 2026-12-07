<!-- Màn hình Login được Vue Router hiển thị tại /login. -->
<template>
  <div class="row justify-content-center py-4">
    <div class="col-md-6 col-lg-5">
      <div class="lib-card p-4 shadow-sm">
        <div class="text-center mb-4">
          <div
            class="d-inline-flex align-items-center justify-content-center rounded-circle text-white mb-3"
            style="width: 58px; height: 58px; background: linear-gradient(135deg, #0b2247, #2563eb);"
          >
            <i class="fa-solid fa-book-reader fa-xl"></i>
          </div>
          <h4 class="fw-bold text-primary-emphasis mb-1">Đăng nhập Độc giả</h4>
          <p class="small text-muted mb-0">Cổng tra cứu và đăng ký mượn sách trực tuyến</p>
        </div>

        <form @submit.prevent="handleLogin">
          <div class="mb-3">
            <label class="form-label small fw-semibold">Email</label>
            <input
              v-model="form.Email"
              type="email"
              class="form-control"
              placeholder="docgia@student.ctu.edu.vn"
              required
            />
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold">Mật khẩu</label>
            <input
              v-model="form.MatKhau"
              type="password"
              class="form-control"
              placeholder="Nhập mật khẩu..."
              required
            />
          </div>

          <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

          <div class="d-grid mb-3">
            <button type="submit" class="btn lib-btn-primary py-2" :disabled="!isFormValid || loading">
              <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
              Đăng nhập
            </button>
          </div>
        </form>

        <div class="d-flex justify-content-between small mb-3">
          <router-link to="/forgot-password" class="text-decoration-none">Quên mật khẩu?</router-link>
          <router-link to="/register" class="text-decoration-none fw-semibold">Đăng ký tài khoản mới</router-link>
        </div>

        <div class="position-relative text-center my-3">
          <hr />
          <span class="position-absolute top-50 start-50 translate-middle bg-white px-3 small text-muted">hoặc</span>
        </div>

        <!-- Nút đăng nhập Google OAuth 2.0 -->
        <div class="d-flex flex-column align-items-center">
          <div ref="googleBtnRef"></div>
          <small v-if="!googleConfigured" class="text-muted text-center mt-2">
            (Google Sign-In sẵn sàng khi cấu hình <code>VITE_GOOGLE_CLIENT_ID</code>)
          </small>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import authService from "@/services/auth.service";

const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();
const googleBtnRef = ref(null);
const loading = ref(false);
const errorMsg = ref("");

const form = reactive({
  Email: "",
  MatKhau: "",
});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const googleConfigured = Boolean(googleClientId && !googleClientId.startsWith("your_"));

// Kiểm tra đã nhập email và mật khẩu để bật thao tác đăng nhập. Dùng trong LoginView.
const isFormValid = computed(() => form.Email.trim() && form.MatKhau.length >= 1);

// Gửi biểu mẫu đăng nhập và xử lý kết quả xác thực. Dùng trong LoginView.
async function handleLogin() {
  errorMsg.value = "";
  loading.value = true;
  try {
    const res = await authService.login(form);
    authStore.setSession(res.token, res.user);
    router.push(route.query.redirect || "/");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Đăng nhập thất bại.";
  } finally {
    loading.value = false;
  }
}

// Dùng thông tin Google trả về để đăng nhập độc giả. Dùng trong LoginView.
async function handleGoogleCredential(response) {
  if (!response?.credential) return;
  errorMsg.value = "";
  loading.value = true;
  try {
    const res = await authService.loginWithGoogle(response.credential);
    authStore.setSession(res.token, res.user);
    router.push(route.query.redirect || "/");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Đăng nhập bằng Google thất bại.";
  } finally {
    loading.value = false;
  }
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  if (googleConfigured && window.google?.accounts?.id && googleBtnRef.value) {
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: handleGoogleCredential,
    });
    window.google.accounts.id.renderButton(googleBtnRef.value, {
      theme: "outline",
      size: "large",
      text: "signin_with",
      width: 300,
    });
  }
});
</script>

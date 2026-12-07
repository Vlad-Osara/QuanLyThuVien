<!-- Màn hình ForgotPassword được Vue Router hiển thị tại /forgot-password. -->
<template>
  <div class="row justify-content-center py-4">
    <div class="col-md-6 col-lg-5">
      <div class="lib-card p-4 shadow-sm">
        <h4 class="fw-bold text-primary-emphasis text-center mb-1">Đặt lại mật khẩu</h4>
        <p class="small text-muted text-center mb-4">Xác thực bằng mã OTP gửi về email đã đăng ký</p>

        <form v-if="step === 1" @submit.prevent="requestOtp">
          <div class="mb-3">
            <label class="form-label small fw-semibold">Email tài khoản</label>
            <input v-model="email" type="email" class="form-control" placeholder="Nhập email đã đăng ký..." required />
          </div>
          <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          <div class="d-grid">
            <button type="submit" class="btn lib-btn-primary" :disabled="loading">
              <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
              Gửi mã OTP
            </button>
          </div>
        </form>

        <form v-else @submit.prevent="confirmReset">
          <div class="alert alert-info py-2 small">
            {{ infoMsg }}
            <span v-if="devOtp" class="d-block mt-1 fw-bold">Mã OTP (Dev): {{ devOtp }}</span>
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold">Mã OTP (6 chữ số)</label>
            <input v-model="otpCode" type="text" class="form-control" maxlength="8" required />
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold">Mật khẩu mới (tối thiểu 8 ký tự)</label>
            <input v-model="newPassword" type="password" class="form-control" minlength="8" required />
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold">Xác nhận mật khẩu mới</label>
            <input v-model="confirmPassword" type="password" class="form-control" minlength="8" required />
          </div>
          <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          <div v-if="successMsg" class="alert alert-success py-2 small">{{ successMsg }}</div>
          <div class="d-grid gap-2">
            <button type="submit" class="btn lib-btn-primary" :disabled="loading">Xác nhận đặt lại mật khẩu</button>
            <button type="button" class="btn btn-light border btn-sm" @click="step = 1">Gửi lại OTP</button>
          </div>
        </form>

        <div class="text-center small mt-3">
          <router-link to="/login" class="text-decoration-none">Quay lại đăng nhập</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authService from "@/services/auth.service";

const router = useRouter();
const step = ref(1);
const email = ref("");
const otpCode = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMsg = ref("");
const infoMsg = ref("");
const successMsg = ref("");
const devOtp = ref("");

// Gửi email từ biểu mẫu để yêu cầu OTP. Dùng trong ForgotPasswordView.
async function requestOtp() {
  errorMsg.value = "";
  loading.value = true;
  try {
    const res = await authService.requestPasswordReset(email.value);
    infoMsg.value = res.message;
    devOtp.value = res.devOtp || "";
    step.value = 2;
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể gửi mã OTP.";
  } finally {
    loading.value = false;
  }
}

// Gửi OTP và mật khẩu mới từ biểu mẫu đặt lại. Dùng trong ForgotPasswordView.
async function confirmReset() {
  errorMsg.value = "";
  successMsg.value = "";
  if (newPassword.value !== confirmPassword.value) {
    errorMsg.value = "Mật khẩu xác nhận không khớp.";
    return;
  }
  loading.value = true;
  try {
    const res = await authService.confirmPasswordReset({
      Email: email.value,
      OTPCode: otpCode.value,
      MatKhauMoi: newPassword.value,
    });
    successMsg.value = res.message;
    setTimeout(() => router.push("/login"), 1400);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Đặt lại mật khẩu thất bại.";
  } finally {
    loading.value = false;
  }
}
</script>

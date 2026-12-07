<!-- Màn hình Register được Vue Router hiển thị tại /register. -->
<template>
  <div class="row justify-content-center py-3">
    <div class="col-md-7 col-lg-5">
      <div class="lib-card p-4 shadow-sm">
        <div class="text-center mb-4">
          <h4 class="fw-bold text-primary-emphasis mb-1">Đăng ký tài khoản Độc giả</h4>
          <p class="small text-muted mb-0">Tạo thẻ độc giả trực tuyến để mượn sách tại thư viện</p>
        </div>

        <form @submit.prevent="handleRegister" novalidate>
          <div class="mb-3">
            <label class="form-label small fw-semibold">Email *</label>
            <input
              v-model="form.Email"
              type="email"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.Email }"
              placeholder="email@example.com"
            />
            <div v-if="fieldErrors.Email" class="invalid-feedback">{{ fieldErrors.Email }}</div>
          </div>

          <div class="mb-3">
            <label class="form-label small fw-semibold">Mật khẩu (tối thiểu 8 ký tự) *</label>
            <input
              v-model="form.MatKhau"
              type="password"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.MatKhau }"
            />
            <div v-if="fieldErrors.MatKhau" class="invalid-feedback">{{ fieldErrors.MatKhau }}</div>
          </div>

          <div class="mb-3">
            <label class="form-label small fw-semibold">Xác nhận mật khẩu *</label>
            <input
              v-model="confirmPassword"
              type="password"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.confirmPassword }"
            />
            <div v-if="fieldErrors.confirmPassword" class="invalid-feedback">{{ fieldErrors.confirmPassword }}</div>
          </div>

          <div v-if="errorMsg" class="alert alert-danger py-2 small mt-3">{{ errorMsg }}</div>
          <div v-if="successMsg" class="alert alert-success py-2 small mt-3">{{ successMsg }}</div>

          <div class="d-grid mt-4">
            <button type="submit" class="btn lib-btn-primary py-2" :disabled="loading">
              <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
              Đăng ký tài khoản
            </button>
          </div>
        </form>

        <div class="text-center small mt-3">
          Đã có tài khoản?
          <router-link to="/login" class="fw-semibold text-decoration-none">Đăng nhập ngay</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import authService from "@/services/auth.service";

const router = useRouter();
const loading = ref(false);
const errorMsg = ref("");
const successMsg = ref("");
const confirmPassword = ref("");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = reactive({
  Email: "",
  MatKhau: "",
});

const fieldErrors = reactive({
  Email: "",
  MatKhau: "",
  confirmPassword: "",
});

// Kiểm tra các trường và hiển thị lỗi trước khi gửi biểu mẫu. Dùng trong RegisterView.
function validateForm() {
  fieldErrors.Email = "";
  fieldErrors.MatKhau = "";
  fieldErrors.confirmPassword = "";

  const email = form.Email.trim();
  if (!email) {
    fieldErrors.Email = "Vui lòng nhập email.";
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.Email = "Địa chỉ email không đúng định dạng.";
  }

  if (!form.MatKhau) {
    fieldErrors.MatKhau = "Vui lòng nhập mật khẩu.";
  } else if (form.MatKhau.length < 8) {
    fieldErrors.MatKhau = "Mật khẩu phải có tối thiểu 8 ký tự.";
  }

  if (!confirmPassword.value) {
    fieldErrors.confirmPassword = "Vui lòng xác nhận mật khẩu.";
  } else if (form.MatKhau !== confirmPassword.value) {
    fieldErrors.confirmPassword = "Mật khẩu xác nhận không khớp.";
  }

  return !fieldErrors.Email && !fieldErrors.MatKhau && !fieldErrors.confirmPassword;
}

// Kiểm tra và gửi biểu mẫu đăng ký độc giả. Dùng trong RegisterView.
async function handleRegister() {
  errorMsg.value = "";
  successMsg.value = "";
  if (!validateForm()) {
    errorMsg.value = "Vui lòng kiểm tra lại các thông tin bắt buộc hoặc bị sai định dạng.";
    return;
  }
  loading.value = true;
  try {
    const res = await authService.register({
      Email: form.Email.trim(),
      MatKhau: form.MatKhau,
      XacNhanMatKhau: confirmPassword.value,
    });
    successMsg.value = `Đăng ký thành công (Mã thẻ: ${res.user?.MaDocGia}). Đang chuyển về trang đăng nhập...`;
    setTimeout(() => router.push("/login"), 1400);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Đăng ký thất bại.";
  } finally {
    loading.value = false;
  }
}
</script>

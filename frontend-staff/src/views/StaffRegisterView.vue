<!-- Màn hình StaffRegister được Vue Router hiển thị tại /staff-register. -->
<template>
  <div class="lib-auth-backdrop my-2">
    <div class="row justify-content-center">
      <div class="col-md-7 col-lg-6">
        <div class="lib-card p-4 shadow-lg">
          <div class="text-center mb-4">
            <h4 class="fw-bold text-primary-emphasis mb-1">Đăng ký làm nhân viên</h4>
            <p class="small text-muted mb-0">
              Hồ sơ cần được Quản trị viên phê duyệt trước khi tài khoản thủ thư được kích hoạt.
            </p>
          </div>

          <div v-if="createdApp" class="alert alert-success p-4 text-center">
            <i class="fa-solid fa-circle-check fa-2x mb-2 text-success"></i>
            <h5 class="fw-bold">Đã gửi hồ sơ thành công!</h5>
            <p class="small mb-2">Vui lòng lưu lại mã hồ sơ dưới đây để tra cứu tiến độ xét duyệt:</p>
            <div class="fs-4 fw-bold text-primary my-2">{{ createdApp.MaHoSo }}</div>
            <div class="d-flex justify-content-center gap-2 mt-3">
              <router-link to="/staff-application-status" class="btn lib-btn-primary btn-sm">
                Tra cứu trạng thái hồ sơ
              </router-link>
              <router-link to="/login" class="btn btn-light border btn-sm">Đăng nhập</router-link>
            </div>
          </div>

          <form v-else @submit.prevent="submitApp" novalidate>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Họ và tên *</label>
              <input
                v-model="form.HoTenNV"
                type="text"
                class="form-control"
                :class="{ 'is-invalid': fieldErrors.HoTenNV }"
              />
              <div v-if="fieldErrors.HoTenNV" class="invalid-feedback">{{ fieldErrors.HoTenNV }}</div>
            </div>
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Số điện thoại *</label>
                <input
                  v-model="form.SoDienThoai"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.SoDienThoai }"
                  placeholder="0912345678"
                />
                <div v-if="fieldErrors.SoDienThoai" class="invalid-feedback">{{ fieldErrors.SoDienThoai }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Email *</label>
                <input
                  v-model="form.Email"
                  type="email"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.Email }"
                  placeholder="ungvien@example.com"
                />
                <div v-if="fieldErrors.Email" class="invalid-feedback">{{ fieldErrors.Email }}</div>
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Địa chỉ *</label>
              <input
                v-model="form.DiaChi"
                type="text"
                class="form-control"
                :class="{ 'is-invalid': fieldErrors.DiaChi }"
              />
              <div v-if="fieldErrors.DiaChi" class="invalid-feedback">{{ fieldErrors.DiaChi }}</div>
            </div>
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Mật khẩu (tối thiểu 8 ký tự) *</label>
                <input
                  v-model="form.MatKhau"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.MatKhau }"
                />
                <div v-if="fieldErrors.MatKhau" class="invalid-feedback">{{ fieldErrors.MatKhau }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Nhập lại mật khẩu *</label>
                <input
                  v-model="confirmPassword"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.confirmPassword }"
                />
                <div v-if="fieldErrors.confirmPassword" class="invalid-feedback">{{ fieldErrors.confirmPassword }}</div>
              </div>
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

            <div class="d-grid">
              <button type="submit" class="btn lib-btn-primary py-2" :disabled="loading">
                <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
                Gửi hồ sơ đăng ký
              </button>
            </div>
          </form>

          <div class="text-center small mt-3">
            Đã có tài khoản?
            <router-link to="/login" class="fw-semibold text-decoration-none">Đăng nhập nhân viên</router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import staffAppService from "@/services/staff-application.service";

const loading = ref(false);
const errorMsg = ref("");
const createdApp = ref(null);
const confirmPassword = ref("");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;

const form = reactive({
  HoTenNV: "",
  SoDienThoai: "",
  Email: "",
  DiaChi: "",
  MatKhau: "",
});

const fieldErrors = reactive({
  HoTenNV: "",
  SoDienThoai: "",
  Email: "",
  DiaChi: "",
  MatKhau: "",
  confirmPassword: "",
});

// Kiểm tra các trường và hiển thị lỗi trước khi gửi biểu mẫu. Dùng trong StaffRegisterView.
function validateForm() {
  Object.keys(fieldErrors).forEach((k) => {
    fieldErrors[k] = "";
  });

  if (!form.HoTenNV.trim()) fieldErrors.HoTenNV = "Vui lòng nhập họ và tên.";

  const phone = form.SoDienThoai.trim();
  if (!phone) {
    fieldErrors.SoDienThoai = "Vui lòng nhập số điện thoại.";
  } else if (!PHONE_REGEX.test(phone)) {
    fieldErrors.SoDienThoai = "Số điện thoại phải bắt đầu bằng số 0 và gồm 10-11 chữ số.";
  }

  const email = form.Email.trim();
  if (!email) {
    fieldErrors.Email = "Vui lòng nhập email.";
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.Email = "Địa chỉ email không đúng định dạng.";
  }

  if (!form.DiaChi.trim()) fieldErrors.DiaChi = "Vui lòng nhập địa chỉ.";

  if (!form.MatKhau) {
    fieldErrors.MatKhau = "Vui lòng nhập mật khẩu.";
  } else if (form.MatKhau.length < 8) {
    fieldErrors.MatKhau = "Mật khẩu phải có tối thiểu 8 ký tự.";
  }

  if (!confirmPassword.value) {
    fieldErrors.confirmPassword = "Vui lòng nhập lại mật khẩu.";
  } else if (form.MatKhau !== confirmPassword.value) {
    fieldErrors.confirmPassword = "Mật khẩu nhập lại không khớp.";
  }

  return !Object.values(fieldErrors).some(Boolean);
}

// Gửi biểu mẫu ứng tuyển nhân viên sau khi kiểm tra đầu vào. Dùng trong StaffRegisterView.
async function submitApp() {
  errorMsg.value = "";
  if (!validateForm()) {
    errorMsg.value = "Vui lòng kiểm tra lại các thông tin bắt buộc hoặc bị sai định dạng.";
    return;
  }
  loading.value = true;
  try {
    const res = await staffAppService.submit({
      ...form,
      XacNhanMatKhau: confirmPassword.value,
    });
    createdApp.value = res.application;
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể gửi hồ sơ đăng ký.";
  } finally {
    loading.value = false;
  }
}
</script>

<!-- Màn hình StaffLogin được Vue Router hiển thị tại /login. -->
<template>
  <div class="lib-auth-backdrop my-2">
    <div class="row justify-content-center">
      <div class="col-md-6 col-lg-5">
        <div class="lib-card p-4 shadow-lg">
          <div class="text-center mb-4">
            <div
              class="d-inline-flex align-items-center justify-content-center rounded-circle text-white mb-3"
              style="width: 58px; height: 58px; background: linear-gradient(135deg, #0b2247, #2563eb);"
            >
              <i class="fa-solid fa-user-shield fa-xl"></i>
            </div>
            <h4 class="fw-bold text-primary-emphasis mb-1">Đăng nhập cho nhân viên</h4>
            <p class="small text-muted mb-0">Cổng nghiệp vụ dành cho Thủ thư và Quản trị viên</p>
          </div>

          <form @submit.prevent="handleLogin">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Email nhân viên</label>
              <input v-model="form.Email" type="email" class="form-control" placeholder="staff@library.edu.vn" required />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Mật khẩu</label>
              <input v-model="form.MatKhau" type="password" class="form-control" placeholder="Nhập mật khẩu..." required />
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

            <div class="d-grid mb-3">
              <button type="submit" class="btn lib-btn-primary py-2" :disabled="!form.Email || !form.MatKhau || loading">
                <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
                Đăng nhập
              </button>
            </div>
          </form>

          <div class="text-center small d-flex flex-column gap-1 border-top pt-3">
            <div>
              <router-link to="/forgot-password" class="text-decoration-none">Quên mật khẩu? (Thủ thư)</router-link>
            </div>
            <div>
              Bạn muốn đăng ký làm nhân viên?
              <router-link to="/staff-register" class="fw-semibold text-decoration-none">Gửi hồ sơ đăng ký</router-link>
            </div>
            <div>
              Đã đăng ký?
              <router-link to="/staff-application-status" class="fw-semibold text-decoration-none">Tra cứu trạng thái hồ sơ</router-link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import authService from "@/services/auth.service";

const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();
const loading = ref(false);
const errorMsg = ref("");
const form = reactive({ Email: "", MatKhau: "" });

// Gửi biểu mẫu đăng nhập và xử lý kết quả xác thực. Dùng trong StaffLoginView.
async function handleLogin() {
  errorMsg.value = "";
  loading.value = true;
  try {
    const res = await authService.login(form);
    authStore.setSession(res.token, res.user);
    if (route.query.redirect) {
      router.push(route.query.redirect);
    } else if (res.user?.ChucVu === "ADMIN") {
      router.push("/admin/users");
    } else {
      router.push("/manager/borrows");
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Đăng nhập thất bại.";
  } finally {
    loading.value = false;
  }
}
</script>

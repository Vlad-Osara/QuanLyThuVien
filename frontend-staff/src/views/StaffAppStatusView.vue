<!-- Màn hình StaffAppStatus được Vue Router hiển thị tại /staff-application-status. -->
<template>
  <div class="lib-auth-backdrop my-2">
    <div class="row justify-content-center">
      <div class="col-md-7 col-lg-5">
        <div class="lib-card p-4 shadow-lg">
          <div class="text-center mb-4">
            <span class="badge bg-primary-subtle text-primary-emphasis mb-2">HỒ SƠ ỨNG TUYỂN</span>
            <h4 class="fw-bold text-primary-emphasis mb-1">Tra cứu trạng thái đăng ký</h4>
            <p class="small text-muted mb-0">Nhập mã hồ sơ và số điện thoại hoặc email đã đăng ký</p>
          </div>

          <form @submit.prevent="lookup">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Mã hồ sơ *</label>
              <input v-model="form.MaHoSo" type="text" class="form-control" placeholder="HS-00001" required />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Số điện thoại hoặc Email đã đăng ký *</label>
              <input v-model="form.LienHe" type="text" class="form-control" placeholder="0912345678 hoặc email@example.com" required />
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

            <div class="d-grid mb-3">
              <button type="submit" class="btn lib-btn-primary py-2" :disabled="loading">
                <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
                Tra cứu hồ sơ
              </button>
            </div>
          </form>

          <div v-if="result" class="border rounded-3 p-3 bg-primary bg-opacity-10 border-primary-subtle">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong class="text-dark">{{ result.HoTenNV }}</strong>
              <span
                class="badge"
                :class="{
                  'bg-warning text-dark': result.TrangThai === 'ChoDuyet',
                  'bg-success': result.TrangThai === 'DaDuyet',
                  'bg-danger': result.TrangThai === 'TuChoi',
                }"
              >
                {{ statusText(result.TrangThai) }}
              </span>
            </div>
            <div class="small text-muted">Mã hồ sơ: <strong>{{ result.MaHoSo }}</strong></div>
            <div class="small text-muted">Ngày gửi: {{ new Date(result.ThoiGianGui).toLocaleString("vi-VN") }}</div>
            <div v-if="result.ThoiGianXuLy" class="small text-muted">
              Ngày xử lý: {{ new Date(result.ThoiGianXuLy).toLocaleString("vi-VN") }}
            </div>
            <div v-if="result.TrangThai === 'ChoDuyet'" class="small text-primary mt-2">
              Bạn chưa thể đăng nhập cho đến khi hồ sơ được Quản trị viên phê duyệt.
            </div>
            <div v-if="result.TrangThai === 'TuChoi'" class="small text-danger mt-2">
              Lý do từ chối: <strong>{{ result.LyDoTuChoi }}</strong>
            </div>
            <div v-if="result.HuongDan" class="small text-success fw-semibold mt-2">
              {{ result.HuongDan }}
            </div>
          </div>

          <div class="text-center small mt-3 d-flex justify-content-center gap-3">
            <router-link to="/login" class="text-decoration-none">Quay lại đăng nhập</router-link>
            <router-link to="/staff-register" class="text-decoration-none">Đăng ký nhân viên</router-link>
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
const result = ref(null);
const form = reactive({ MaHoSo: "", LienHe: "" });

// Tra cứu hồ sơ ứng tuyển theo thông tin đối chiếu. Dùng trong StaffAppStatusView.
async function lookup() {
  loading.value = true;
  errorMsg.value = "";
  result.value = null;
  try {
    result.value = await staffAppService.lookup(form);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không tìm thấy hồ sơ phù hợp.";
  } finally {
    loading.value = false;
  }
}

// Đổi trạng thái hồ sơ ứng tuyển thành nhãn hiển thị. Dùng trong StaffAppStatusView.
function statusText(st) {
  if (st === "ChoDuyet") return "Chờ duyệt";
  if (st === "DaDuyet") return "Đã duyệt";
  if (st === "TuChoi") return "Từ chối";
  return st;
}
</script>

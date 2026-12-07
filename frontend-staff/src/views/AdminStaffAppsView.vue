<!-- Màn hình AdminStaffApps được Vue Router hiển thị tại /admin/staff-applications. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Quản trị nhân sự</div>
        <h3 class="fw-bold mb-1">Duyệt hồ sơ nhân viên</h3>
        <p class="small text-muted mb-0">Chỉ hồ sơ được duyệt mới tạo tài khoản thủ thư (STAFF) và có thể đăng nhập.</p>
      </div>
      <div class="d-flex gap-2">
        <select v-model="filterStatus" class="form-select form-select-sm" style="width: 170px;" @change="fetchApps">
          <option value="ChoDuyet">Chờ duyệt</option>
          <option value="DaDuyet">Đã duyệt</option>
          <option value="TuChoi">Từ chối</option>
          <option value="">Tất cả</option>
        </select>
        <button class="btn btn-light border btn-sm" @click="fetchApps">Làm mới</button>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">{{ toastMsg }}</div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <div v-if="items.length === 0" class="lib-card p-5 text-center text-muted">
      Không có hồ sơ ứng tuyển nào trong mục này.
    </div>

    <div v-else class="d-flex flex-column gap-3">
      <div v-for="app in items" :key="app.MaHoSo" class="lib-card p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary-subtle text-primary-emphasis">{{ app.MaHoSo }}</span>
              <span
                class="badge"
                :class="{
                  'bg-warning text-dark': app.TrangThai === 'ChoDuyet',
                  'bg-success': app.TrangThai === 'DaDuyet',
                  'bg-danger': app.TrangThai === 'TuChoi',
                }"
              >
                {{ app.TrangThai === "ChoDuyet" ? "Chờ duyệt" : app.TrangThai === "DaDuyet" ? "Đã duyệt" : "Từ chối" }}
              </span>
            </div>
            <h5 class="fw-bold mb-1">{{ app.HoTenNV }}</h5>
            <div class="small text-muted">
              SĐT: <strong>{{ app.SoDienThoai }}</strong> • Email: <strong>{{ app.Email }}</strong>
            </div>
            <div class="small text-muted">Địa chỉ: {{ app.DiaChi }}</div>
            <div class="small text-secondary mt-1">
              Gửi lúc: {{ new Date(app.ThoiGianGui).toLocaleString("vi-VN") }}
              <span v-if="app.MaNV"> • Mã NV đã cấp: <strong>{{ app.MaNV }}</strong></span>
            </div>
            <div v-if="app.LyDoTuChoi" class="small text-danger mt-1">Lý do từ chối: {{ app.LyDoTuChoi }}</div>
          </div>

          <div v-if="app.TrangThai === 'ChoDuyet'" class="d-flex gap-2">
            <button class="btn lib-btn-primary btn-sm px-3" @click="approveApp(app)">
              Duyệt &amp; tạo tài khoản
            </button>
            <button class="btn btn-outline-danger btn-sm px-3" @click="rejectTarget = app; rejectReason = ''">
              Từ chối hồ sơ
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal từ chối hồ sơ -->
    <div v-if="rejectTarget" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div class="modal-header bg-danger text-white">
            <h5 class="modal-title fw-bold">Từ Chối Hồ Sơ Nhân Viên</h5>
            <button type="button" class="btn-close btn-close-white" @click="rejectTarget = null"></button>
          </div>
          <form @submit.prevent="submitReject">
            <div class="modal-body p-4">
              <p class="small">Từ chối hồ sơ <strong>{{ rejectTarget.MaHoSo }}</strong> của <strong>{{ rejectTarget.HoTenNV }}</strong>.</p>
              <label class="form-label small fw-semibold">Lý do từ chối *</label>
              <textarea v-model="rejectReason" rows="3" class="form-control" required></textarea>
            </div>
            <div class="modal-footer bg-light">
              <button type="button" class="btn btn-light border" @click="rejectTarget = null">Hủy</button>
              <button type="submit" class="btn btn-danger">Xác nhận từ chối</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import staffAppService from "@/services/staff-application.service";

const items = ref([]);
const filterStatus = ref("ChoDuyet");
const toastMsg = ref("");
const errorMsg = ref("");
const rejectTarget = ref(null);
const rejectReason = ref("");

// Tải hồ sơ ứng tuyển cho màn hình xét duyệt. Dùng trong AdminStaffAppsView.
async function fetchApps() {
  items.value = await staffAppService.listAll({ trangThai: filterStatus.value });
}

// Gửi yêu cầu duyệt hồ sơ ứng tuyển đang chọn. Dùng trong AdminStaffAppsView.
async function approveApp(app) {
  toastMsg.value = "";
  errorMsg.value = "";
  try {
    const res = await staffAppService.approve(app.MaHoSo);
    toastMsg.value = `${res.message} (${res.application?.MaNV})`;
    await fetchApps();
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể duyệt hồ sơ.";
  }
}

// Gửi lý do từ chối từ hộp thoại đang mở. Dùng trong AdminStaffAppsView.
async function submitReject() {
  toastMsg.value = "";
  errorMsg.value = "";
  try {
    const res = await staffAppService.reject(rejectTarget.value.MaHoSo, { LyDoTuChoi: rejectReason.value });
    toastMsg.value = res.message;
    rejectTarget.value = null;
    await fetchApps();
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể từ chối hồ sơ.";
  }
}

// Khởi tạo màn hình khi Vue mount component. Tải hồ sơ ứng tuyển cho màn hình xét duyệt.
onMounted(fetchApps);
</script>

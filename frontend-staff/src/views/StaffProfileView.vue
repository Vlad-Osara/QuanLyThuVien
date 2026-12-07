<!-- Màn hình StaffProfile được Vue Router hiển thị tại /profile. -->
<template>
  <div>
    <div class="small text-primary fw-bold text-uppercase">Hồ sơ nhân viên</div>
    <h3 class="fw-bold mb-4">Thông Tin Tài Khoản</h3>

    <div class="row g-4">
      <!-- Card bên trái -->
      <div class="col-lg-4">
        <div class="lib-card p-4 text-center">
          <img
            v-if="profile?.AnhDaiDien"
            :src="profile.AnhDaiDien"
            alt="Avatar"
            class="rounded-circle object-fit-cover border border-3 border-primary-subtle mb-3"
            width="96"
            height="96"
          />
          <div
            v-else
            class="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold fs-2 mb-3"
            style="
              width: 96px;
              height: 96px;
              background: linear-gradient(135deg, #0b2247, #2563eb);
            "
          >
            {{ initials }}
          </div>
          <h5 class="fw-bold mb-1">{{ profile?.HoTen }}</h5>
          <span class="badge bg-primary-subtle text-primary-emphasis mb-2"
            >Mã nhân viên: {{ profile?.MaNV }}</span
          >
          <div class="mb-3">
            <span
              class="badge"
              :class="profile?.ChucVu === 'ADMIN' ? 'bg-danger' : 'bg-primary'"
            >
              {{ profile?.ChucVu === "ADMIN" ? "QUẢN TRỊ VIÊN" : "THỦ THƯ" }}
            </span>
          </div>
          <div
            class="text-start small border-top pt-3 d-flex flex-column gap-2"
          >
            <div class="d-flex justify-content-between">
              <span class="text-muted">Email:</span>
              <strong>{{ profile?.Email }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số điện thoại:</span>
              <strong>{{ profile?.SoDienThoai }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Địa chỉ:</span>
              <strong class="text-end">{{ profile?.DiaChi || "—" }}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Card bên phải: Cập nhật thông tin cơ bản (ẩn ngày sinh & giới tính) -->
      <div class="col-lg-8">
        <div class="lib-card p-4">
          <div class="small text-primary fw-bold text-uppercase">
            Tài khoản nhân viên
          </div>
          <h5 class="fw-bold mb-1">Thông tin cơ bản</h5>
          <p class="small text-muted mb-3">
            Bạn có thể tự cập nhật họ tên, số điện thoại, địa chỉ, ảnh đại diện
            và đổi mật khẩu. Mã nhân viên và chức vụ được quản lý riêng.
          </p>

          <form @submit.prevent="saveProfile">
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Mã nhân viên</label>
                <input
                  :value="profile?.MaNV"
                  class="form-control bg-light"
                  disabled
                />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Chức vụ</label>
                <input
                  :value="
                    profile?.ChucVu === 'ADMIN' ? 'Quản trị viên' : 'Thủ thư'
                  "
                  class="form-control bg-light"
                  disabled
                />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Họ và tên *</label>
                <input
                  v-model="form.HoTen"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold"
                  >Số điện thoại *</label
                >
                <input
                  v-model="form.SoDienThoai"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold">Địa chỉ</label>
                <input v-model="form.DiaChi" type="text" class="form-control" />
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold"
                  >Ảnh đại diện mới (JPG, PNG, WebP)</label
                >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="form-control"
                  @change="onFile"
                />
              </div>
            </div>

            <hr />
            <div class="small fw-bold text-muted mb-2">
              Đổi mật khẩu (bỏ trống nếu không đổi)
            </div>
            <div class="row g-3 mb-3">
              <div class="col-md-4">
                <label class="form-label small">Mật khẩu hiện tại</label>
                <input
                  v-model="form.MatKhauHienTai"
                  type="password"
                  class="form-control"
                />
              </div>
              <div class="col-md-4">
                <label class="form-label small">Mật khẩu mới</label>
                <input
                  v-model="form.MatKhauMoi"
                  type="password"
                  class="form-control"
                />
              </div>
              <div class="col-md-4">
                <label class="form-label small">Xác nhận mật khẩu mới</label>
                <input
                  v-model="form.XacNhanMatKhau"
                  type="password"
                  class="form-control"
                />
              </div>
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">
              {{ errorMsg }}
            </div>
            <div v-if="successMsg" class="alert alert-success py-2 small">
              {{ successMsg }}
            </div>

            <button
              type="submit"
              class="btn lib-btn-primary px-4"
              :disabled="saving"
            >
              <i v-if="saving" class="fa-solid fa-spinner fa-spin me-1"></i>
              Lưu thay đổi
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import profileService from "@/services/profile.service";

const authStore = useAuthStore();
const profile = ref(authStore.user);
const saving = ref(false);
const errorMsg = ref("");
const successMsg = ref("");
const file = ref(null);

const form = reactive({
  HoTen: "",
  SoDienThoai: "",
  DiaChi: "",
  MatKhauHienTai: "",
  MatKhauMoi: "",
  XacNhanMatKhau: "",
});

// Lấy chữ viết tắt để hiển thị ảnh đại diện mặc định. Dùng trong StaffProfileView.
const initials = computed(() => {
  const parts = (profile.value?.HoTen || "NV").split(/\s+/).filter(Boolean);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (parts[0]?.[0] || "N").toUpperCase();
});

// Điền các trường biểu mẫu từ hồ sơ hiện hành. Dùng trong StaffProfileView.
function syncForm(p) {
  if (!p) return;
  form.HoTen = p.HoTen || "";
  form.SoDienThoai = p.SoDienThoai || "";
  form.DiaChi = p.DiaChi || "";
  form.MatKhauHienTai = "";
  form.MatKhauMoi = "";
  form.XacNhanMatKhau = "";
}

// Lấy tệp đã chọn từ sự kiện input để dùng khi lưu. Dùng trong StaffProfileView.
function onFile(e) {
  file.value = e.target.files?.[0] || null;
}

// Gửi các trường hồ sơ và tệp nếu có rồi đồng bộ giao diện. Dùng trong StaffProfileView.
async function saveProfile() {
  errorMsg.value = "";
  successMsg.value = "";
  if (form.MatKhauMoi && form.MatKhauMoi !== form.XacNhanMatKhau) {
    errorMsg.value = "Mật khẩu xác nhận không khớp.";
    return;
  }
  saving.value = true;
  try {
    const fd = new FormData();
    fd.append("HoTen", form.HoTen);
    fd.append("SoDienThoai", form.SoDienThoai);
    fd.append("DiaChi", form.DiaChi);
    if (form.MatKhauMoi) {
      fd.append("MatKhauHienTai", form.MatKhauHienTai);
      fd.append("MatKhauMoi", form.MatKhauMoi);
    }
    if (file.value) fd.append("AnhDaiDien", file.value);

    const res = await profileService.update(fd);
    profile.value = res.user;
    authStore.updateUser(res.user);
    syncForm(res.user);
    file.value = null;
    successMsg.value = res.message;
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể cập nhật hồ sơ.";
  } finally {
    saving.value = false;
  }
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(async () => {
  try {
    const p = await profileService.get();
    profile.value = p;
    authStore.updateUser(p);
    syncForm(p);
  } catch {
    syncForm(profile.value);
  }
});
</script>

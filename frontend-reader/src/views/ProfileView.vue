<!-- Màn hình Profile được Vue Router hiển thị tại /profile. -->
<template>
  <div>
    <div
      class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2"
    >
      <div>
        <div class="small text-primary fw-bold text-uppercase">
          Tài khoản độc giả
        </div>
        <h3 class="fw-bold mb-0">Hồ sơ cá nhân &amp; Phiếu mượn</h3>
      </div>
      <router-link to="/" class="btn lib-btn-outline btn-sm">
        <i class="fa-solid fa-magnifying-glass me-1"></i> Tìm thêm sách
      </router-link>
    </div>

    <div class="row g-4">
      <!-- Thẻ thông tin độc giả -->
      <div class="col-lg-4">
        <div class="lib-card p-4 text-center mb-4">
          <div class="mb-3 position-relative d-inline-block">
            <img
              v-if="profile?.AnhDaiDien"
              :src="profile.AnhDaiDien"
              alt="Avatar"
              class="rounded-circle object-fit-cover border border-3 border-primary-subtle"
              width="96"
              height="96"
            />
            <div
              v-else
              class="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold fs-2"
              style="
                width: 96px;
                height: 96px;
                background: linear-gradient(135deg, #0b2247, #2563eb);
              "
            >
              {{ initials }}
            </div>
          </div>
          <h5 class="fw-bold mb-1">{{ fullName }}</h5>
          <span class="badge bg-primary-subtle text-primary-emphasis mb-2">
            Mã thẻ: {{ profile?.MaDocGia }}
          </span>
          <div class="mb-3">
            <span
              class="lib-badge-status"
              :class="
                profile?.TrangThai === 'HoatDong'
                  ? 'bg-success-subtle text-success-emphasis'
                  : 'bg-danger-subtle text-danger-emphasis'
              "
            >
              <i class="fa-solid fa-circle-dot"></i>
              {{ statusLabel(profile?.TrangThai) }}
            </span>
          </div>

          <div
            class="text-start small border-top pt-3 d-flex flex-column gap-2"
          >
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số điểm tiêu cực:</span>
              <strong
                :class="
                  (profile?.DiemTieuCuc || 0) > 3
                    ? 'text-danger'
                    : 'text-primary'
                "
              >
                {{ profile?.DiemTieuCuc || 0 }} / 3
              </strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Email:</span>
              <strong>{{ profile?.Email }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số điện thoại:</span>
              <strong>{{ profile?.DienThoai || "Chưa cập nhật" }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Giới tính:</span>
              <strong>{{ profile?.Phai === false ? "Nữ" : "Nam" }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Địa chỉ:</span>
              <strong class="text-end">{{
                profile?.DiaChi || "Chưa cập nhật"
              }}</strong>
            </div>
          </div>

          <button
            class="btn lib-btn-outline btn-sm w-100 mt-3"
            @click="showEditForm = !showEditForm"
          >
            <i class="fa-solid fa-pen-to-square me-1"></i>
            {{
              showEditForm
                ? "Đóng chỉnh sửa hồ sơ"
                : "Chỉnh sửa hồ sơ & mật khẩu"
            }}
          </button>
        </div>

        <!-- Form chỉnh sửa hồ sơ -->
        <div v-if="showEditForm" class="lib-card p-4">
          <h6 class="fw-bold text-primary-emphasis mb-3">
            Cập nhật thông tin cá nhân
          </h6>
          <form @submit.prevent="saveProfile">
            <div class="mb-2">
              <label class="form-label small fw-semibold"
                >Họ và tên đệm *</label
              >
              <input
                v-model="editForm.HoLot"
                type="text"
                class="form-control form-control-sm"
                required
              />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Tên *</label>
              <input
                v-model="editForm.Ten"
                type="text"
                class="form-control form-control-sm"
                required
              />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Số điện thoại</label>
              <input
                v-model="editForm.DienThoai"
                type="text"
                class="form-control form-control-sm"
              />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Ngày sinh</label>
              <input
                v-model="editForm.NgaySinh"
                type="date"
                class="form-control form-control-sm"
              />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Giới tính</label>
              <select
                v-model="editForm.Phai"
                class="form-select form-select-sm"
              >
                <option :value="true">Nam</option>
                <option :value="false">Nữ</option>
              </select>
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Địa chỉ</label>
              <input
                v-model="editForm.DiaChi"
                type="text"
                class="form-control form-control-sm"
              />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold"
                >Ảnh đại diện (JPG/PNG/WebP)</label
              >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="form-control form-control-sm"
                @change="onFileChange"
              />
            </div>

            <!-- Ẩn mục đổi mật khẩu nếu tài khoản đăng nhập bằng Google -->
            <template v-if="profile?.CoMatKhau">
              <hr />
              <div class="small fw-bold text-muted mb-2">
                Đổi mật khẩu (bỏ trống nếu không đổi)
              </div>
              <div class="mb-2">
                <label class="form-label small">Mật khẩu hiện tại</label>
                <input
                  v-model="editForm.MatKhauHienTai"
                  type="password"
                  class="form-control form-control-sm"
                />
              </div>
              <div class="mb-2">
                <label class="form-label small"
                  >Mật khẩu mới (tối thiểu 8 ký tự)</label
                >
                <input
                  v-model="editForm.MatKhauMoi"
                  type="password"
                  class="form-control form-control-sm"
                />
              </div>
              <div class="mb-3">
                <label class="form-label small">Xác nhận mật khẩu mới</label>
                <input
                  v-model="editForm.XacNhanMatKhau"
                  type="password"
                  class="form-control form-control-sm"
                />
              </div>
            </template>

            <div v-if="profileErr" class="alert alert-danger py-2 small">
              {{ profileErr }}
            </div>
            <div v-if="profileMsg" class="alert alert-success py-2 small">
              {{ profileMsg }}
            </div>

            <button
              type="submit"
              class="btn lib-btn-primary btn-sm w-100"
              :disabled="savingProfile"
            >
              <i
                v-if="savingProfile"
                class="fa-solid fa-spinner fa-spin me-1"
              ></i>
              Lưu thay đổi
            </button>
          </form>
        </div>
      </div>

      <!-- Cột phải: Sách đang mượn & lịch sử-->
      <div class="col-lg-8">
        <div class="lib-card p-4">
          <div class="small text-primary fw-bold text-uppercase">
            Hoạt động thư viện
          </div>
          <h5 class="fw-bold mb-1">Sách đang mượn và lịch sử</h5>
          <p class="small text-muted mb-3">
            Theo dõi yêu cầu chờ duyệt, lịch hẹn nhận/trả sách và các giao dịch
            trước đây.
          </p>

          <!-- Tabs -->
          <div class="d-flex flex-wrap gap-2 mb-3">
            <button
              class="btn btn-sm px-3"
              :class="
                activeTab === 'active' ? 'lib-btn-primary' : 'btn-light border'
              "
              @click="switchTab('active')"
            >
              <i class="fa-solid fa-book-open me-1"></i>
              Đang mượn
              <span class="badge bg-white text-primary ms-1">{{
                counts.dangMuon
              }}</span>
            </button>
            <button
              class="btn btn-sm px-3"
              :class="
                activeTab === 'pending' ? 'lib-btn-primary' : 'btn-light border'
              "
              @click="switchTab('pending')"
            >
              <i class="fa-regular fa-clock me-1"></i>
              Chờ duyệt / Chờ nhận
              <span class="badge bg-white text-primary ms-1">{{
                counts.pending
              }}</span>
            </button>
            <button
              class="btn btn-sm px-3"
              :class="
                activeTab === 'history' ? 'lib-btn-primary' : 'btn-light border'
              "
              @click="switchTab('history')"
            >
              <i class="fa-solid fa-clock-rotate-left me-1"></i>
              Lịch sử
              <span class="badge bg-white text-primary ms-1">{{
                counts.history
              }}</span>
            </button>
          </div>

          <div v-if="borrowMsg" class="alert alert-success py-2 small">
            {{ borrowMsg }}
          </div>
          <div v-if="borrowErr" class="alert alert-danger py-2 small">
            {{ borrowErr }}
          </div>

          <div v-if="loadingBorrows" class="text-center py-4 text-primary">
            <i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải danh sách
            phiếu mượn...
          </div>

          <div
            v-else-if="borrows.length === 0"
            class="text-center py-5 text-muted border rounded-3 bg-light"
          >
            <i
              class="fa-regular fa-folder-open fa-2x mb-2 text-primary opacity-50"
            ></i>
            <div>Không có phiếu mượn nào trong mục này.</div>
          </div>

          <div v-else class="table-responsive rounded-3 border">
            <table class="table table-hover lib-table mb-0 small">
              <thead>
                <tr>
                  <th>Sách</th>
                  <th>Ngày ĐK / Mượn</th>
                  <th>Hạn nhận / Hạn trả</th>
                  <th>Trạng thái</th>
                  <th>Ghi chú</th>
                  <th class="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in borrows" :key="b.MaPhieuMuon">
                  <td>
                    <div class="fw-bold text-dark">{{ b.TenSach }}</div>
                    <div class="text-muted" style="font-size: 0.75rem">
                      {{ b.MaPhieuMuon }} • {{ b.MaSach }}
                    </div>
                  </td>
                  <td>
                    <div v-if="b.NgayMuon">{{ formatDate(b.NgayMuon) }}</div>
                    <div v-else>{{ formatDate(b.NgayDangKy) }}</div>
                  </td>
                  <td>
                    <div
                      v-if="b.TrangThai === 'ChoNhan' && b.HanNhan"
                      class="text-primary fw-semibold"
                    >
                      Nhận trước: {{ formatDate(b.HanNhan) }}
                    </div>
                    <div
                      v-else-if="b.NgayHenTra"
                      :class="isOverdue(b) ? 'text-danger fw-bold' : ''"
                    >
                      {{ formatDate(b.NgayHenTra) }}
                      <div
                        v-if="b.SoLanGiaHan > 0"
                        class="text-info"
                        style="font-size: 0.72rem"
                      >
                        (Đã gia hạn {{ b.SoLanGiaHan }} lần)
                      </div>
                    </div>
                    <span v-else class="text-muted">—</span>
                  </td>
                  <td>
                    <span class="badge" :class="borrowBadgeClass(b.TrangThai)">
                      {{ borrowStatusText(b.TrangThai) }}
                    </span>
                  </td>
                  <td>{{ b.GhiChu || "—" }}</td>
                  <td class="text-end">
                    <button
                      v-if="
                        b.TrangThai === 'ChoDuyet' || b.TrangThai === 'ChoNhan'
                      "
                      class="btn btn-outline-danger btn-sm"
                      @click="cancelBorrow(b)"
                    >
                      Hủy yêu cầu
                    </button>
                    <button
                      v-else-if="canExtend(b)"
                      class="btn lib-btn-outline btn-sm"
                      @click="extendBorrow(b)"
                    >
                      <i class="fa-solid fa-calendar-plus me-1"></i> Gia hạn +7
                      ngày
                    </button>
                    <span v-else class="text-muted">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :visible="confirmState.visible"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :variant="confirmState.variant"
      :loading="confirmState.loading"
      @confirm="handleConfirm"
      @cancel="confirmState.visible = false"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import profileService from "@/services/profile.service";
import borrowService from "@/services/borrow.service";
import ConfirmModal from "@/components/ConfirmModal.vue";

const authStore = useAuthStore();
const profile = ref(authStore.user);
const showEditForm = ref(false);
const savingProfile = ref(false);
const profileErr = ref("");
const profileMsg = ref("");
const selectedFile = ref(null);
const confirmState = reactive({
  visible: false,
  title: "",
  message: "",
  confirmText: "Xác nhận",
  variant: "warning",
  loading: false,
  onConfirm: null,
});

async function handleConfirm() {
  if (!confirmState.onConfirm) return;
  confirmState.loading = true;
  try {
    await confirmState.onConfirm();
  } finally {
    confirmState.loading = false;
    confirmState.visible = false;
  }
}

const activeTab = ref("active");
const borrows = ref([]);
const loadingBorrows = ref(false);
const borrowMsg = ref("");
const borrowErr = ref("");
const counts = reactive({ dangMuon: 0, pending: 0, history: 0 });

const editForm = reactive({
  HoLot: "",
  Ten: "",
  DienThoai: "",
  NgaySinh: "",
  Phai: true,
  DiaChi: "",
  MatKhauHienTai: "",
  MatKhauMoi: "",
  XacNhanMatKhau: "",
});

// Lấy họ tên để hiển thị thông tin người dùng. Dùng trong ProfileView.
const fullName = computed(() =>
  profile.value
    ? `${profile.value.HoLot || ""} ${profile.value.Ten || ""}`.trim()
    : "",
);

// Lấy chữ viết tắt để hiển thị ảnh đại diện mặc định. Dùng trong ProfileView.
const initials = computed(() => {
  const parts = fullName.value.split(/\s+/).filter(Boolean);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (fullName.value[0] || "D").toUpperCase();
});

// Điền các trường chỉnh sửa từ hồ sơ độc giả. Dùng trong ProfileView.
function syncEditForm(p) {
  if (!p) return;
  editForm.HoLot = p.HoLot || "";
  editForm.Ten = p.Ten || "";
  editForm.DienThoai = p.DienThoai || "";
  editForm.NgaySinh = p.NgaySinh
    ? new Date(p.NgaySinh).toISOString().slice(0, 10)
    : "";
  editForm.Phai = p.Phai !== false;
  editForm.DiaChi = p.DiaChi || "";
  editForm.MatKhauHienTai = "";
  editForm.MatKhauMoi = "";
  editForm.XacNhanMatKhau = "";
}

// Tải hồ sơ để hiển thị và điền biểu mẫu. Dùng trong ProfileView.
async function fetchProfile() {
  try {
    const data = await profileService.get();
    profile.value = data;
    authStore.updateUser(data);
    syncEditForm(data);
  } catch {
    // ignore
  }
}

// Lấy tệp ảnh đại diện từ input để gửi khi lưu hồ sơ. Dùng trong ProfileView.
function onFileChange(e) {
  selectedFile.value = e.target.files?.[0] || null;
}

// Gửi các trường hồ sơ và tệp nếu có rồi đồng bộ giao diện. Dùng trong ProfileView.
async function saveProfile() {
  profileErr.value = "";
  profileMsg.value = "";
  if (editForm.MatKhauMoi && editForm.MatKhauMoi !== editForm.XacNhanMatKhau) {
    profileErr.value = "Mật khẩu mới và xác nhận mật khẩu không khớp.";
    return;
  }

  savingProfile.value = true;
  try {
    const fd = new FormData();
    fd.append("HoLot", editForm.HoLot);
    fd.append("Ten", editForm.Ten);
    fd.append("DienThoai", editForm.DienThoai);
    fd.append("NgaySinh", editForm.NgaySinh);
    fd.append("Phai", String(editForm.Phai));
    fd.append("DiaChi", editForm.DiaChi);
    if (editForm.MatKhauMoi) {
      fd.append("MatKhauHienTai", editForm.MatKhauHienTai);
      fd.append("MatKhauMoi", editForm.MatKhauMoi);
    }
    if (selectedFile.value) {
      fd.append("AnhDaiDien", selectedFile.value);
    }

    const res = await profileService.update(fd);
    profile.value = res.user;
    authStore.updateUser(res.user);
    syncEditForm(res.user);
    selectedFile.value = null;
    profileMsg.value = res.message;
  } catch (err) {
    profileErr.value =
      err.response?.data?.message || "Không thể cập nhật hồ sơ.";
  } finally {
    savingProfile.value = false;
  }
}

// Tải phiếu mượn cho tab hiện hành. Dùng trong ProfileView.
async function fetchBorrows() {
  loadingBorrows.value = true;
  try {
    const res = await borrowService.getMyBorrows({
      group: activeTab.value,
      limit: 30,
    });
    borrows.value = res.items || [];
    if (res.counts) {
      counts.dangMuon = res.counts.dangMuon || 0;
      counts.pending = res.counts.pending || 0;
      counts.history = res.counts.history || 0;
    }
  } finally {
    loadingBorrows.value = false;
  }
}

// Đổi nhóm dữ liệu đang hiển thị và tải danh sách tương ứng. Dùng trong ProfileView.
function switchTab(tab) {
  activeTab.value = tab;
  borrowMsg.value = "";
  borrowErr.value = "";
  fetchBorrows();
}

// Yêu cầu hủy phiếu mượn được chọn. Dùng trong ProfileView.
function cancelBorrow(b) {
  confirmState.title = "Hủy yêu cầu mượn sách";
  confirmState.message = `Bạn có chắc chắn muốn hủy yêu cầu mượn "${b.TenSach}" (${b.MaPhieuMuon})?`;
  confirmState.confirmText = "Hủy phiếu";
  confirmState.variant = "warning";
  confirmState.onConfirm = async () => {
    borrowMsg.value = "";
    borrowErr.value = "";
    try {
      const res = await borrowService.cancel(b.MaPhieuMuon);
      borrowMsg.value = res.message;
      await fetchBorrows();
    } catch (err) {
      borrowErr.value =
        err.response?.data?.message || "Không thể hủy phiếu mượn.";
    }
  };
  confirmState.visible = true;
}

// Yêu cầu gia hạn phiếu mượn được chọn. Dùng trong ProfileView.
async function extendBorrow(b) {
  borrowMsg.value = "";
  borrowErr.value = "";
  try {
    const res = await borrowService.extend(b.MaPhieuMuon);
    borrowMsg.value = res.message;
    await fetchBorrows();
  } catch (err) {
    borrowErr.value =
      err.response?.data?.message || "Không thể gia hạn phiếu mượn.";
  }
}

// Kiểm tra điều kiện hiển thị thao tác gia hạn trên giao diện. Dùng trong ProfileView.
function canExtend(b) {
  return (
    b.TrangThai === "DangMuon" &&
    (b.SoLanGiaHan || 0) < 1 &&
    b.NgayHenTra &&
    new Date() <= new Date(b.NgayHenTra)
  );
}

// Kiểm tra phiếu có đang mượn và đã qua hạn trả hay không. Dùng trong ProfileView.
function isOverdue(b) {
  return (
    b.TrangThai === "DangMuon" &&
    b.NgayHenTra &&
    new Date() > new Date(b.NgayHenTra)
  );
}

// Đổi mã trạng thái thành nhãn hiển thị. Dùng trong ProfileView.
function statusLabel(st) {
  if (st === "HoatDong") return "Đang Hoạt Động";
  if (st === "DanhSachDen") return "Danh sách đen";
  if (st === "Khoa") return "Đang khóa";
  return st || "";
}

// Đổi trạng thái phiếu thành nội dung hiển thị. Dùng trong ProfileView.
function borrowStatusText(st) {
  const map = {
    ChoDuyet: "Chờ duyệt",
    ChoNhan: "Chờ nhận",
    DangMuon: "Đang mượn",
    DaTra: "Đã trả",
    MatSach: "Mất sách",
    TuChoi: "Từ chối",
    DaHuy: "Đã hủy",
    HuHongHoanToan: "Hư hỏng hoàn toàn",
    HuHao: "Hư hao",
    NhanTre: "Nhận trễ",
  };
  return map[st] || st;
}

// Chọn lớp CSS của nhãn trạng thái phiếu. Dùng trong ProfileView.
function borrowBadgeClass(st) {
  const map = {
    ChoDuyet: "bg-info-subtle text-info-emphasis",
    ChoNhan: "bg-primary text-white",
    DangMuon: "bg-success-subtle text-success-emphasis",
    DaTra: "bg-secondary-subtle text-secondary-emphasis",
    DaHuy: "bg-light text-dark border",
    TuChoi: "bg-danger-subtle text-danger-emphasis",
    MatSach: "bg-danger text-white",
    HuHongHoanToan: "bg-danger text-white",
    HuHao: "bg-warning-subtle text-warning-emphasis",
    NhanTre: "bg-warning-subtle text-warning-emphasis",
  };
  return map[st] || "bg-secondary";
}

// Định dạng ngày để hiển thị trên giao diện. Dùng trong ProfileView.
function formatDate(d) {
  return d ? new Date(d).toLocaleDateString("vi-VN") : "—";
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  fetchProfile();
  fetchBorrows();
});
</script>

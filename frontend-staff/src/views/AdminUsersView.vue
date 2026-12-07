<!-- Màn hình AdminUsers được Vue Router hiển thị tại /admin/users. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">
          Quản trị hệ thống
        </div>
        <h3 class="fw-bold mb-0">Quản Lý Tài Khoản</h3>
      </div>
      <button
        class="btn btn-light border btn-sm"
        @click="fetchUsers(pagination.page)"
      >
        <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
      </button>
    </div>

    <!-- Thanh tìm kiếm & Tabs -->
    <div class="lib-card p-3 mb-3">
      <div class="input-group input-group-sm mb-3">
        <span class="input-group-text bg-white text-primary"
          ><i class="fa-solid fa-magnifying-glass"></i
        ></span>
        <input
          v-model="q"
          type="text"
          class="form-control"
          placeholder="Tìm theo mã tài khoản, họ tên, email hoặc số điện thoại..."
          @keyup.enter="fetchUsers(1)"
        />
        <button class="btn lib-btn-primary" @click="fetchUsers(1)">Tìm</button>
      </div>

      <div class="row g-2">
        <div class="col-6 col-md-3 d-grid">
          <button
            class="btn btn-sm"
            :class="tab === 'all' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('all')"
          >
            Tất cả ({{ counts.all }})
          </button>
        </div>
        <div class="col-6 col-md-3 d-grid">
          <button
            class="btn btn-sm"
            :class="
              tab === 'blacklist' ? 'lib-btn-primary' : 'btn-light border'
            "
            @click="switchTab('blacklist')"
          >
            Danh sách đen ({{ counts.blacklist }})
          </button>
        </div>
        <div class="col-6 col-md-3 d-grid">
          <button
            class="btn btn-sm"
            :class="tab === 'locked' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('locked')"
          >
            Tài khoản/thẻ bị khóa ({{ counts.locked }})
          </button>
        </div>
        <div class="col-6 col-md-3 d-grid">
          <button
            class="btn btn-sm"
            :class="tab === 'deleted' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('deleted')"
          >
            Tài khoản đã xóa ({{ counts.deleted }})
          </button>
        </div>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">
      {{ toastMsg }}
    </div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">
      {{ errorMsg }}
    </div>

    <div class="lib-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Mã tài khoản</th>
              <th>Họ và tên</th>
              <th>Số điện thoại / Email</th>
              <th>Vai trò / Chức vụ</th>
              <th>Trạng thái</th>
              <th>Vi phạm</th>
              <th class="text-end">Thao tác quản trị</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.MaTaiKhoan">
              <td class="fw-bold">{{ u.MaTaiKhoan }}</td>
              <td>
                <div class="fw-bold text-dark">{{ u.HoTen }}</div>
                <div class="text-muted">{{ u.DiaChi || "—" }}</div>
              </td>
              <td>
                <div>{{ u.SoDienThoai || "—" }}</div>
                <div class="text-muted">{{ u.Email }}</div>
              </td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-danger': u.VaiTro === 'ADMIN',
                    'bg-primary': u.VaiTro === 'STAFF',
                    'bg-secondary': u.VaiTro === 'USER',
                  }"
                >
                  {{ roleLabel(u.VaiTro) }}
                </span>
              </td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-success-subtle text-success-emphasis':
                      u.TrangThai === 'HoatDong',
                    'bg-danger-subtle text-danger-emphasis':
                      u.TrangThai === 'Khoa',
                    'bg-dark text-white': u.TrangThai === 'DanhSachDen',
                  }"
                >
                  {{ statusLabel(u.TrangThai) }}
                </span>
              </td>
              <td>
                <span
                  v-if="u.VaiTro === 'USER'"
                  class="fw-bold"
                  :class="u.DiemTieuCuc > 3 ? 'text-danger' : ''"
                >
                  {{ u.DiemTieuCuc }} / 3
                </span>
                <span v-else class="text-muted">—</span>
              </td>
              <td class="text-end">
                <template
                  v-if="
                    u.VaiTro === 'ADMIN' ||
                    u.MaTaiKhoan === authStore.user?.MaNV
                  "
                >
                  <span class="text-muted">—</span>
                </template>
                <template v-else-if="tab === 'deleted'">
                  <button
                    class="btn lib-btn-primary btn-sm"
                    @click="restoreUser(u)"
                  >
                    Khôi phục
                  </button>
                </template>
                <template v-else>
                  <div class="d-flex justify-content-end gap-1 flex-wrap">
                    <button
                      v-if="u.TrangThai === 'DanhSachDen'"
                      class="btn lib-btn-outline btn-sm"
                      @click="openUnblacklistModal(u)"
                    >
                      Xét gỡ danh sách đen
                    </button>
                    <button
                      v-if="u.TrangThai !== 'Khoa'"
                      class="btn btn-outline-danger btn-sm"
                      @click="openLockModal(u, 'lock')"
                    >
                      Khóa
                    </button>
                    <button
                      v-else
                      class="btn btn-outline-success btn-sm"
                      @click="openLockModal(u, 'unlock')"
                    >
                      Mở khóa
                    </button>
                    <button
                      v-if="u.TrangThai === 'Khoa'"
                      class="btn btn-light border text-danger btn-sm"
                      title="Xóa mềm (khi khóa đủ 30 ngày)"
                      @click="softDeleteUser(u)"
                    >
                      <i class="fa-regular fa-trash-can"></i>
                    </button>
                  </div>
                </template>
              </td>
            </tr>
            <tr v-if="users.length === 0">
              <td colspan="7" class="text-center py-4 text-muted">
                Không có tài khoản phù hợp.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Khóa / Mở khóa -->
    <div
      v-if="lockTarget"
      class="modal fade show d-block"
      tabindex="-1"
      style="background: rgba(15, 23, 42, 0.55)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div
            class="modal-header text-white"
            style="background: linear-gradient(90deg, #0b2247, #1d4ed8)"
          >
            <h5 class="modal-title fw-bold">
              {{
                lockAction === "lock" ? "Khóa Tài Khoản" : "Mở Khóa Tài Khoản"
              }}
            </h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              @click="lockTarget = null"
            ></button>
          </div>
          <form @submit.prevent="submitLockAction">
            <div class="modal-body p-4">
              <p class="small mb-3">
                Tài khoản: <strong>{{ lockTarget.HoTen }}</strong> ({{
                  lockTarget.MaTaiKhoan
                }})
              </p>
              <label class="form-label small fw-semibold"
                >Lý do thực hiện *</label
              >
              <textarea
                v-model="lockReason"
                rows="3"
                class="form-control"
                required
                placeholder="Nhập lý do rõ ràng..."
              ></textarea>
            </div>
            <div class="modal-footer bg-light">
              <button
                type="button"
                class="btn btn-light border"
                @click="lockTarget = null"
              >
                Hủy
              </button>
              <button type="submit" class="btn lib-btn-primary">
                Xác nhận
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Modal Xét gỡ danh sách đen -->
    <div
      v-if="unblacklistTarget"
      class="modal fade show d-block"
      tabindex="-1"
      style="background: rgba(15, 23, 42, 0.55)"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div
            class="modal-header text-white"
            style="background: linear-gradient(90deg, #0b2247, #1d4ed8)"
          >
            <h5 class="modal-title fw-bold">
              Xét Gỡ Độc Giả Khỏi Danh Sách Đen
            </h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              @click="unblacklistTarget = null"
            ></button>
          </div>
          <form @submit.prevent="submitUnblacklist">
            <div class="modal-body p-4">
              <div class="mb-3 small">
                Độc giả: <strong>{{ unblacklistTarget.HoTen }}</strong> ({{
                  unblacklistTarget.MaTaiKhoan
                }}) • Điểm tiêu cực hiện tại:
                <strong class="text-danger">{{
                  unblacklistTarget.DiemTieuCuc
                }}</strong>
              </div>

              <div class="mb-3">
                <div class="small fw-bold mb-2">Lịch sử vi phạm</div>
                <div
                  v-if="readerViolations.length === 0"
                  class="small text-muted"
                >
                  Không có vi phạm.
                </div>
                <div
                  v-else
                  class="table-responsive border rounded-3"
                  style="max-height: 200px"
                >
                  <table class="table table-sm mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th>Mã VP</th>
                        <th>Loại</th>
                        <th>Số tiền</th>
                        <th>Thanh toán</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="v in readerViolations" :key="v.MaViPham">
                        <td>{{ v.MaViPham }}</td>
                        <td>{{ v.LoaiViPham }}</td>
                        <td>
                          {{ Number(v.SoTien || 0).toLocaleString("vi-VN") }} đ
                        </td>
                        <td>
                          <span
                            class="badge"
                            :class="
                              v.TrangThaiThanhToan === 'ChuaThanhToan'
                                ? 'bg-danger'
                                : 'bg-success'
                            "
                          >
                            {{ v.TrangThaiThanhToan }}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label small fw-semibold"
                    >Điểm tiêu cực mới (0 – 3) *</label
                  >
                  <input
                    v-model.number="newNegativePoints"
                    type="number"
                    min="0"
                    max="3"
                    class="form-control"
                    required
                  />
                </div>
                <div class="col-md-8">
                  <label class="form-label small fw-semibold"
                    >Lý do gỡ danh sách đen *</label
                  >
                  <input
                    v-model="unblacklistReason"
                    type="text"
                    class="form-control"
                    placeholder="Đã hoàn tất khắc phục và thanh toán phạt"
                    required
                  />
                </div>
              </div>

              <div v-if="modalError" class="alert alert-danger py-2 small mt-3">
                {{ modalError }}
              </div>
            </div>
            <div class="modal-footer bg-light">
              <button
                type="button"
                class="btn btn-light border"
                @click="unblacklistTarget = null"
              >
                Hủy
              </button>
              <button type="submit" class="btn lib-btn-primary">
                Gỡ khỏi danh sách đen
              </button>
            </div>
          </form>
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
import { onMounted, reactive, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import userAdminService from "@/services/user-admin.service";
import ConfirmModal from "@/components/ConfirmModal.vue";

const authStore = useAuthStore();
const users = ref([]);
const tab = ref("all");
const q = ref("");
const toastMsg = ref("");
const errorMsg = ref("");
const modalError = ref("");
const confirmState = reactive({
  visible: false,
  title: "",
  message: "",
  confirmText: "Xác nhận",
  variant: "danger",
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

const counts = reactive({ all: 0, blacklist: 0, locked: 0, deleted: 0 });
const pagination = reactive({ page: 1, totalPages: 1 });

const lockTarget = ref(null);
const lockAction = ref("lock");
const lockReason = ref("");

const unblacklistTarget = ref(null);
const readerViolations = ref([]);
const newNegativePoints = ref(0);
const unblacklistReason = ref("");

// Tải một trang tài khoản theo bộ lọc quản trị. Dùng trong AdminUsersView.
async function fetchUsers(page = 1) {
  errorMsg.value = "";
  const params = { q: q.value, page, limit: 20 };
  if (tab.value === "blacklist") params.status = "DanhSachDen";
  else if (tab.value === "locked") params.status = "Khoa";
  else if (tab.value === "deleted") params.deleted = true;

  const res = await userAdminService.listUsers(params);
  users.value = res.items || [];
  pagination.page = res.page || 1;
  pagination.totalPages = res.totalPages || 1;
  if (res.counts) Object.assign(counts, res.counts);
}

// Đổi nhóm dữ liệu đang hiển thị và tải danh sách tương ứng. Dùng trong AdminUsersView.
function switchTab(t) {
  tab.value = t;
  toastMsg.value = "";
  fetchUsers(1);
}

// Chọn tài khoản và thao tác trước khi mở hộp thoại khóa hoặc mở khóa. Dùng trong AdminUsersView.
function openLockModal(u, action) {
  lockTarget.value = u;
  lockAction.value = action;
  lockReason.value = "";
}

// Gửi thao tác khóa hoặc mở khóa với lý do đã nhập. Dùng trong AdminUsersView.
async function submitLockAction() {
  errorMsg.value = "";
  toastMsg.value = "";
  try {
    const res =
      lockAction.value === "lock"
        ? await userAdminService.lockUser(
            lockTarget.value.MaTaiKhoan,
            lockReason.value,
          )
        : await userAdminService.unlockUser(
            lockTarget.value.MaTaiKhoan,
            lockReason.value,
          );
    toastMsg.value = res.message;
    lockTarget.value = null;
    await fetchUsers(pagination.page);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Thao tác thất bại.";
  }
}

// Nạp vi phạm và mở hộp thoại xử lý danh sách đen. Dùng trong AdminUsersView.
async function openUnblacklistModal(u) {
  unblacklistTarget.value = u;
  newNegativePoints.value = 0;
  unblacklistReason.value = "";
  modalError.value = "";
  const res = await userAdminService.getReaderViolations(u.MaTaiKhoan);
  readerViolations.value = res.violations || [];
}

// Gửi lý do và điểm mới để đưa độc giả ra khỏi danh sách đen. Dùng trong AdminUsersView.
async function submitUnblacklist() {
  modalError.value = "";
  try {
    const res = await userAdminService.removeFromBlacklist(
      unblacklistTarget.value.MaTaiKhoan,
      {
        DiemTieuCucMoi: newNegativePoints.value,
        LyDo: unblacklistReason.value,
      },
    );
    toastMsg.value = res.message;
    unblacklistTarget.value = null;
    await fetchUsers(pagination.page);
  } catch (err) {
    modalError.value =
      err.response?.data?.message || "Không thể gỡ khỏi danh sách đen.";
  }
}

// Đánh dấu xóa mềm tài khoản đích. Dùng trong AdminUsersView.
function softDeleteUser(u) {
  confirmState.title = "Xóa mềm tài khoản";
  confirmState.message = `Bạn có chắc chắn muốn xóa mềm tài khoản ${u.HoTen} (${u.MaTaiKhoan})?`;
  confirmState.confirmText = "Xóa mềm";
  confirmState.variant = "danger";
  confirmState.onConfirm = async () => {
    errorMsg.value = "";
    toastMsg.value = "";
    try {
      const res = await userAdminService.softDeleteUser(u.MaTaiKhoan);
      toastMsg.value = res.message;
      await fetchUsers(pagination.page);
    } catch (err) {
      errorMsg.value =
        err.response?.data?.message || "Không thể xóa mềm tài khoản.";
    }
  };
  confirmState.visible = true;
}

// Phục hồi tài khoản đã xóa mềm theo mã. Dùng trong AdminUsersView.
function restoreUser(u) {
  confirmState.title = "Khôi phục tài khoản";
  confirmState.message = `Khôi phục tài khoản ${u.HoTen} (${u.MaTaiKhoan}) về trạng thái Khóa?`;
  confirmState.confirmText = "Khôi phục";
  confirmState.variant = "primary";
  confirmState.onConfirm = async () => {
    errorMsg.value = "";
    toastMsg.value = "";
    try {
      const res = await userAdminService.restoreUser(u.MaTaiKhoan);
      toastMsg.value = res.message;
      await fetchUsers(pagination.page);
    } catch (err) {
      errorMsg.value =
        err.response?.data?.message || "Không thể khôi phục tài khoản.";
    }
  };
  confirmState.visible = true;
}

// Đổi mã vai trò tài khoản thành nhãn hiển thị. Dùng trong AdminUsersView.
function roleLabel(r) {
  if (r === "ADMIN") return "QUẢN TRỊ VIÊN";
  if (r === "STAFF") return "THỦ THƯ";
  return "ĐỘC GIẢ (USER)";
}

// Đổi mã trạng thái thành nhãn hiển thị. Dùng trong AdminUsersView.
function statusLabel(s) {
  if (s === "HoatDong") return "Hoạt động";
  if (s === "Khoa") return "Đang khóa";
  if (s === "DanhSachDen") return "Danh sách đen";
  return s;
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => fetchUsers(1));
</script>

<!-- Màn hình ManagerPublishers được Vue Router hiển thị tại /manager/publishers. -->
<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Danh mục đối tác xuất bản</div>
        <h3 class="fw-bold mb-0">Quản Lý Nhà Xuất Bản</h3>
      </div>
      <div class="d-flex gap-2">
        <button class="btn lib-btn-primary btn-sm px-3" @click="openCreate">
          <i class="fa-solid fa-plus me-1"></i> Thêm NXB mới
        </button>
        <button class="btn btn-light border btn-sm" @click="fetchPublishers">
          <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
        </button>
      </div>
    </div>

    <div class="lib-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-md-6">
          <input v-model="q" type="text" class="form-control form-control-sm" placeholder="Tìm kiếm NXB theo mã, tên hoặc địa chỉ..." @keyup.enter="fetchPublishers" />
        </div>
        <div class="col-md-3">
          <div class="btn-group btn-group-sm w-100">
            <button class="btn" :class="!showDeleted ? 'lib-btn-primary' : 'btn-light border'" @click="toggleDeleted(false)">Đang hoạt động</button>
            <button class="btn" :class="showDeleted ? 'lib-btn-primary' : 'btn-light border'" @click="toggleDeleted(true)">Đã xóa mềm</button>
          </div>
        </div>
        <div class="col-md-3 text-end small text-muted">
          Tổng cộng: <strong>{{ items.length }}</strong> đơn vị xuất bản
        </div>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">{{ toastMsg }}</div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <div class="lib-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Mã NXB</th>
              <th>Tên Nhà Xuất Bản</th>
              <th>Địa chỉ trụ sở</th>
              <th>Số đầu sách</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in items" :key="p.MaNXB">
              <td class="fw-bold">{{ p.MaNXB }}</td>
              <td class="fw-bold text-dark">{{ p.TenNXB }}</td>
              <td>{{ p.DiaChi || "—" }}</td>
              <td><span class="badge bg-primary-subtle text-primary-emphasis">{{ p.SoDauSach }}</span></td>
              <td class="text-end">
                <template v-if="!showDeleted">
                  <button class="btn btn-light border btn-sm me-1" @click="openEdit(p)">Sửa</button>
                  <button class="btn btn-outline-danger btn-sm" @click="softDelete(p)">Xóa</button>
                </template>
                <template v-else>
                  <button class="btn lib-btn-primary btn-sm" @click="restorePub(p)">Khôi phục</button>
                </template>
              </td>
            </tr>
            <tr v-if="items.length === 0">
              <td colspan="5" class="text-center py-4 text-muted">Không có nhà xuất bản nào.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <PublisherFormModal :visible="modalVisible" :publisher="editingPub" @close="modalVisible = false" @saved="onSaved" />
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
import publisherService from "@/services/publisher.service";
import PublisherFormModal from "@/components/PublisherFormModal.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";

const items = ref([]);
const q = ref("");
const showDeleted = ref(false);
const modalVisible = ref(false);
const editingPub = ref(null);
const toastMsg = ref("");
const errorMsg = ref("");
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

// Tải danh sách nhà xuất bản theo trạng thái đang chọn. Dùng trong ManagerPublishersView.
async function fetchPublishers() {
  items.value = await publisherService.list({ q: q.value, deleted: showDeleted.value });
}

// Chuyển bộ lọc bản ghi xóa mềm và tải lại danh sách. Dùng trong ManagerPublishersView.
function toggleDeleted(val) {
  showDeleted.value = val;
  fetchPublishers();
}

// Mở biểu mẫu ở chế độ thêm mới. Dùng trong ManagerPublishersView.
function openCreate() {
  editingPub.value = null;
  modalVisible.value = true;
}

// Nạp mục đang chọn và mở biểu mẫu chỉnh sửa. Dùng trong ManagerPublishersView.
function openEdit(p) {
  editingPub.value = p;
  modalVisible.value = true;
}

// Xử lý sự kiện lưu thành công từ biểu mẫu và tải lại danh sách. Dùng trong ManagerPublishersView.
async function onSaved() {
  modalVisible.value = false;
  toastMsg.value = "Lưu thông tin nhà xuất bản thành công.";
  await fetchPublishers();
}

// Xác nhận rồi gửi yêu cầu xóa mềm nhà xuất bản đang chọn và tải lại danh sách.
function softDelete(p) {
  confirmState.title = "Xóa mềm nhà xuất bản";
  confirmState.message = `Bạn có chắc chắn muốn xóa mềm nhà xuất bản "${p.TenNXB}" (${p.MaNXB})?`;
  confirmState.confirmText = "Xóa mềm";
  confirmState.variant = "danger";
  confirmState.onConfirm = async () => {
    errorMsg.value = "";
    toastMsg.value = "";
    try {
      const res = await publisherService.softDelete(p.MaNXB);
      toastMsg.value = res.message;
      await fetchPublishers();
    } catch (err) {
      errorMsg.value = err.response?.data?.message || "Không thể xóa nhà xuất bản.";
    }
  };
  confirmState.visible = true;
}

// Khôi phục nhà xuất bản đã xóa mềm. Dùng trong ManagerPublishersView.
async function restorePub(p) {
  errorMsg.value = "";
  toastMsg.value = "";
  try {
    const res = await publisherService.restore(p.MaNXB);
    toastMsg.value = res.message;
    await fetchPublishers();
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể khôi phục nhà xuất bản.";
  }
}

// Khởi tạo màn hình khi Vue mount component. Tải danh sách nhà xuất bản theo trạng thái đang chọn.
onMounted(fetchPublishers);
</script>

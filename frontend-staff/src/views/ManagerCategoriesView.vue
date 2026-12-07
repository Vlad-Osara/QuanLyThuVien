<!-- Màn hình ManagerCategories được Vue Router hiển thị tại /manager/categories. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Phân loại học liệu</div>
        <h3 class="fw-bold mb-0">Quản Lý Thể Loại Sách</h3>
      </div>
      <button class="btn lib-btn-primary btn-sm px-3" @click="openCreate">
        <i class="fa-solid fa-plus me-1"></i> Thêm thể loại mới
      </button>
    </div>

    <div class="lib-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-md-6">
          <input v-model="q" type="text" class="form-control form-control-sm" placeholder="Tìm theo tên hoặc mã thể loại..." @keyup.enter="fetchCategories" />
        </div>
        <div class="col-md-2">
          <button class="btn lib-btn-outline btn-sm" @click="fetchCategories">Tìm kiếm</button>
        </div>
        <div class="col-md-4 text-end small text-muted">Tổng: <strong>{{ items.length }}</strong> thể loại</div>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">{{ toastMsg }}</div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <div class="lib-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Mã thể loại</th>
              <th>Tên thể loại</th>
              <th>Mô tả</th>
              <th>Số đầu sách</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in items" :key="c.MaTheLoai">
              <td class="fw-bold">{{ c.MaTheLoai }}</td>
              <td class="fw-bold text-dark">{{ c.TenTheLoai }}</td>
              <td>{{ c.MoTa || "—" }}</td>
              <td><span class="badge bg-primary-subtle text-primary-emphasis">{{ c.SoDauSach }}</span></td>
              <td class="text-end">
                <button class="btn btn-light border btn-sm me-1" @click="openEdit(c)">Sửa</button>
                <button class="btn btn-outline-danger btn-sm" @click="removeCat(c)">Xóa</button>
              </td>
            </tr>
            <tr v-if="items.length === 0">
              <td colspan="5" class="text-center py-4 text-muted">Không có thể loại nào.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <CategoryFormModal :visible="modalVisible" :category="editingCat" @close="modalVisible = false" @saved="onSaved" />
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
import categoryService from "@/services/category.service";
import CategoryFormModal from "@/components/CategoryFormModal.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";

const items = ref([]);
const q = ref("");
const modalVisible = ref(false);
const editingCat = ref(null);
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

// Tải danh sách thể loại để hiển thị và làm mới sau thao tác. Dùng trong ManagerCategoriesView.
async function fetchCategories() {
  items.value = await categoryService.list({ q: q.value });
}

// Mở biểu mẫu ở chế độ thêm mới. Dùng trong ManagerCategoriesView.
function openCreate() {
  editingCat.value = null;
  modalVisible.value = true;
}

// Nạp mục đang chọn và mở biểu mẫu chỉnh sửa. Dùng trong ManagerCategoriesView.
function openEdit(c) {
  editingCat.value = c;
  modalVisible.value = true;
}

// Xử lý sự kiện lưu thành công từ biểu mẫu và tải lại danh sách. Dùng trong ManagerCategoriesView.
async function onSaved() {
  modalVisible.value = false;
  toastMsg.value = "Lưu thông tin thể loại thành công.";
  await fetchCategories();
}

// Yêu cầu xóa thể loại đã chọn sau khi xác nhận. Dùng trong ManagerCategoriesView.
function removeCat(c) {
  confirmState.title = "Xóa thể loại";
  confirmState.message = `Bạn có chắc chắn muốn xóa thể loại "${c.TenTheLoai}" (${c.MaTheLoai})?`;
  confirmState.confirmText = "Xóa thể loại";
  confirmState.variant = "danger";
  confirmState.onConfirm = async () => {
    errorMsg.value = "";
    toastMsg.value = "";
    try {
      const res = await categoryService.remove(c.MaTheLoai);
      toastMsg.value = res.message;
      await fetchCategories();
    } catch (err) {
      errorMsg.value = err.response?.data?.message || "Không thể xóa thể loại.";
    }
  };
  confirmState.visible = true;
}

// Khởi tạo màn hình khi Vue mount component. Tải danh sách thể loại để hiển thị và làm mới sau thao tác.
onMounted(fetchCategories);
</script>

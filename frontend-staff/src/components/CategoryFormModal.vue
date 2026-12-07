<!-- Biểu mẫu thêm hoặc sửa thể loại được ManagerCategoriesView mở. -->
<template>
  <div v-if="visible" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            {{ isEdit ? "Cập Nhật Thể Loại" : "Thêm Thể Loại Mới" }}
          </h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitForm">
          <div class="modal-body p-4">
            <div v-if="isEdit" class="mb-3">
              <label class="form-label small fw-semibold">Mã thể loại</label>
              <div style="cursor: not-allowed;">
                <input
                  :value="category.MaTheLoai"
                  type="text"
                  class="form-control bg-light text-muted"
                  disabled
                  readonly
                  tabindex="-1"
                  style="pointer-events: none; user-select: none;"
                />
              </div>
              <div class="form-text">Mã thể loại không thể thay đổi.</div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Tên thể loại *</label>
              <input v-model="form.TenTheLoai" type="text" class="form-control" maxlength="100" required />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Mô tả</label>
              <textarea v-model="form.MoTa" rows="3" class="form-control" maxlength="255"></textarea>
            </div>
            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn lib-btn-primary px-4" :disabled="saving">
              {{ isEdit ? "Cập Nhật" : "Lưu Thể Loại" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import categoryService from "@/services/category.service";

const props = defineProps({
  visible: { type: Boolean, default: false },
  category: { type: Object, default: null },
});
const emit = defineEmits(["close", "saved"]);

const saving = ref(false);
const errorMsg = ref("");
const form = reactive({ TenTheLoai: "", MoTa: "" });
// Xác định chế độ sửa từ mã bản ghi được truyền vào hộp thoại. Dùng trong CategoryFormModal.
const isEdit = computed(() => Boolean(props.category?.MaTheLoai));

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => [props.visible, props.category],
  ([vis]) => {
    if (!vis) return;
    errorMsg.value = "";
    form.TenTheLoai = props.category?.TenTheLoai || "";
    form.MoTa = props.category?.MoTa || "";
  }
);

// Gửi dữ liệu để tạo mới hoặc cập nhật theo chế độ của hộp thoại. Dùng trong CategoryFormModal.
async function submitForm() {
  saving.value = true;
  errorMsg.value = "";
  try {
    if (isEdit.value) {
      await categoryService.update(props.category.MaTheLoai, form);
    } else {
      await categoryService.create(form);
    }
    emit("saved");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể lưu thể loại.";
  } finally {
    saving.value = false;
  }
}
</script>

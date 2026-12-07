<!-- Biểu mẫu thêm hoặc sửa nhà xuất bản được ManagerPublishersView mở. -->
<template>
  <div v-if="visible" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            {{ isEdit ? "Cập Nhật Nhà Xuất Bản" : "Thêm Nhà Xuất Bản Mới" }}
          </h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitForm">
          <div class="modal-body p-4">
            <div v-if="isEdit" class="mb-3">
              <label class="form-label small fw-semibold">Mã NXB</label>
              <div style="cursor: not-allowed;">
                <input
                  :value="publisher.MaNXB"
                  type="text"
                  class="form-control bg-light text-muted"
                  disabled
                  readonly
                  tabindex="-1"
                  style="pointer-events: none; user-select: none;"
                />
              </div>
              <div class="form-text">Mã NXB không thể thay đổi.</div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Tên Nhà Xuất Bản *</label>
              <input v-model="form.TenNXB" type="text" class="form-control" maxlength="150" required />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Địa chỉ trụ sở</label>
              <input v-model="form.DiaChi" type="text" class="form-control" maxlength="255" />
            </div>
            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn lib-btn-primary px-4" :disabled="saving">
              <i v-if="saving" class="fa-solid fa-spinner fa-spin me-1"></i>
              {{ isEdit ? "Cập Nhật" : "Lưu NXB" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import publisherService from "@/services/publisher.service";

const props = defineProps({
  visible: { type: Boolean, default: false },
  publisher: { type: Object, default: null },
});
const emit = defineEmits(["close", "saved"]);

const saving = ref(false);
const errorMsg = ref("");
const form = reactive({ TenNXB: "", DiaChi: "" });
// Xác định chế độ sửa từ mã bản ghi được truyền vào hộp thoại. Dùng trong PublisherFormModal.
const isEdit = computed(() => Boolean(props.publisher?.MaNXB));

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => [props.visible, props.publisher],
  ([vis]) => {
    if (!vis) return;
    errorMsg.value = "";
    form.TenNXB = props.publisher?.TenNXB || "";
    form.DiaChi = props.publisher?.DiaChi || "";
  }
);

// Gửi dữ liệu để tạo mới hoặc cập nhật theo chế độ của hộp thoại. Dùng trong PublisherFormModal.
async function submitForm() {
  saving.value = true;
  errorMsg.value = "";
  try {
    if (isEdit.value) {
      await publisherService.update(props.publisher.MaNXB, form);
    } else {
      await publisherService.create(form);
    }
    emit("saved");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể lưu nhà xuất bản.";
  } finally {
    saving.value = false;
  }
}
</script>

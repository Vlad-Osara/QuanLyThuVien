<!-- Hộp thoại nhập lý do từ chối phiếu được ManagerBorrowsView mở. -->
<template>
  <div v-if="borrow" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header bg-danger text-white">
          <h5 class="modal-title fw-bold">Từ Chối Yêu Cầu Mượn Sách</h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitReject">
          <div class="modal-body p-4">
            <p class="small mb-3">
              Từ chối yêu cầu mượn <strong>{{ borrow.TenSach }}</strong> của độc giả
              <strong>{{ borrow.TenDocGia }}</strong> ({{ borrow.MaPhieuMuon }}).
            </p>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Lý do từ chối *</label>
              <select v-model="preset" class="form-select mb-2" @change="applyPreset">
                <option value="Sách đang được thu hồi để kiểm kê / phục chế">Sách đang được thu hồi để kiểm kê / phục chế</option>
                <option value="Độc giả đã đạt định mức tối đa 3 cuốn đang lưu thông">Độc giả đã đạt định mức tối đa 3 cuốn đang lưu thông</option>
                <option value="CUSTOM">Lý do khác (tự nhập)...</option>
              </select>
              <textarea v-model="reason" rows="2" class="form-control" placeholder="Nhập lý do từ chối..." required></textarea>
            </div>
            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn btn-danger px-4" :disabled="saving">
              Xác Nhận Từ Chối
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import borrowService from "@/services/borrow.service";

const props = defineProps({ borrow: { type: Object, default: null } });
const emit = defineEmits(["close", "done"]);

const preset = ref("Sách đang được thu hồi để kiểm kê / phục chế");
const reason = ref(preset.value);
const saving = ref(false);
const errorMsg = ref("");

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => props.borrow,
  (val) => {
    if (val) {
      errorMsg.value = "";
      preset.value = "Sách đang được thu hồi để kiểm kê / phục chế";
      reason.value = preset.value;
    }
  }
);

// Điền lý do từ chối theo mẫu người dùng chọn. Dùng trong RejectBorrowModal.
function applyPreset() {
  reason.value = preset.value === "CUSTOM" ? "" : preset.value;
}

// Gửi lý do từ chối từ hộp thoại đang mở. Dùng trong RejectBorrowModal.
async function submitReject() {
  saving.value = true;
  errorMsg.value = "";
  try {
    await borrowService.reject(props.borrow.MaPhieuMuon, { GhiChu: reason.value });
    emit("done");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể từ chối phiếu mượn.";
  } finally {
    saving.value = false;
  }
}
</script>

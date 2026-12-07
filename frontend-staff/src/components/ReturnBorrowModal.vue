<!-- Hộp thoại xác nhận trả sách được ManagerBorrowsView mở cho phiếu đã chọn. -->
<template>
  <div v-if="borrow" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            <i class="fa-solid fa-book-bookmark me-2"></i>Xác Nhận Trả Sách
          </h5>
          <button type="button" class="btn-close btn-close-white" :disabled="saving" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitReturn">
          <div class="modal-body p-4">
            <div class="bg-light rounded-3 p-3 border small mb-3">
              <div class="mb-1">
                <strong>Mã phiếu:</strong> {{ borrow.MaPhieuMuon }}
              </div>
              <div class="mb-1">
                <strong>Độc giả:</strong> {{ borrow.TenDocGia }} ({{ borrow.MaDocGia }})
              </div>
              <div class="mb-1">
                <strong>Sách mượn:</strong> {{ borrow.TenSach }} ({{ borrow.MaSach }})
              </div>
              <div class="d-flex flex-wrap gap-3 text-muted mt-2 pt-2 border-top">
                <span><strong>Ngày giao:</strong> {{ formatDate(borrow.NgayMuon) }}</span>
                <span :class="overdueDays > 0 ? 'text-danger fw-semibold' : ''">
                  <strong>Hạn trả:</strong> {{ formatDate(borrow.NgayHenTra) }}
                </span>
              </div>
            </div>

            <div v-if="overdueDays > 0" class="alert alert-warning py-2 small mb-3">
              <i class="fa-solid fa-triangle-exclamation me-1"></i>
              Phiếu đã quá hạn <strong>{{ overdueDays }} ngày</strong>. Hệ thống sẽ tự động ghi nhận vi phạm trễ hạn
              (dự kiến <strong>{{ (overdueDays * 2000).toLocaleString("vi-VN") }} VNĐ</strong>).
            </div>
            <div v-else class="alert alert-info py-2 small mb-3">
              <i class="fa-solid fa-circle-info me-1"></i>
              Xác nhận độc giả đã hoàn trả sách nguyên vẹn. Số lượng tồn kho của sách sẽ được cộng lại (+1).
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small mb-0">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" :disabled="saving" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn lib-btn-primary px-4" :disabled="saving">
              <i v-if="saving" class="fa-solid fa-spinner fa-spin me-1"></i>
              Xác nhận trả sách
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import borrowService from "@/services/borrow.service";

const props = defineProps({ borrow: { type: Object, default: null } });
const emit = defineEmits(["close", "done"]);

const saving = ref(false);
const errorMsg = ref("");

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => props.borrow,
  (val) => {
    if (val) {
      errorMsg.value = "";
      saving.value = false;
    }
  }
);

// Tính số ngày trễ để hiển thị trong hộp thoại trả sách. Dùng trong ReturnBorrowModal.
const overdueDays = computed(() => {
  if (!props.borrow?.NgayHenTra) return 0;
  const due = new Date(props.borrow.NgayHenTra);
  const now = new Date();
  if (now <= due) return 0;
  return Math.ceil((now - due) / (1000 * 60 * 60 * 24));
});

// Định dạng ngày để hiển thị trên giao diện. Được gọi từ ManagerBorrowsView.vue.
function formatDate(d) {
  return d ? new Date(d).toLocaleDateString("vi-VN") : "—";
}

// Gửi xác nhận trả sách cùng ghi chú nếu có. Dùng trong ReturnBorrowModal.
async function submitReturn() {
  saving.value = true;
  errorMsg.value = "";
  try {
    const res = await borrowService.confirmReturn(props.borrow.MaPhieuMuon);
    emit("done", res.message || "Đã xác nhận trả sách thành công.");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể xác nhận trả sách.";
  } finally {
    saving.value = false;
  }
}
</script>

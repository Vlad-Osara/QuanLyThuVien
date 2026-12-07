<!-- Hộp thoại ghi nhận mất hoặc hỏng sách được ManagerBorrowsView mở. -->
<template>
  <div v-if="borrow" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">Xử Lý Mất / Hư Hao Sách</h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitReport">
          <div class="modal-body p-4">
            <div class="bg-light rounded-3 p-3 border small mb-3">
              <div><strong>Phiếu:</strong> {{ borrow.MaPhieuMuon }} • <strong>Sách:</strong> {{ borrow.TenSach }}</div>
              <div><strong>Độc giả:</strong> {{ borrow.TenDocGia }} • <strong>Đơn giá sách:</strong> {{ Number(borrow.DonGia || 0).toLocaleString("vi-VN") }} VNĐ</div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Mức độ sự cố *</label>
              <select v-model="mucDo" class="form-select">
                <option value="MatSach">Mất sách (không hoàn kho, bồi thường 100%)</option>
                <option value="HuHongHoanToan">Hư hỏng hoàn toàn ≥ 20% (không hoàn kho, bồi thường 100%)</option>
                <option value="HuHao">Hư hao nhẹ &gt; 0% và &lt; 20% (hoàn kho, bồi thường theo tỷ lệ)</option>
              </select>
            </div>

            <div v-if="mucDo === 'HuHao'" class="mb-3">
              <label class="form-label small fw-semibold">Tỷ lệ hư hao (%) *</label>
              <input v-model.number="tiLeHuHao" type="number" step="0.5" min="0.5" max="19.9" class="form-control" required />
              <div class="form-text">
                Tiền bồi thường dự kiến:
                <strong>{{ Math.ceil(((borrow.DonGia || 0) * (tiLeHuHao || 0)) / 100).toLocaleString("vi-VN") }} VNĐ</strong>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Ghi chú</label>
              <textarea v-model="ghiChu" rows="2" class="form-control" placeholder="Mô tả tình trạng sách..."></textarea>
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn lib-btn-primary px-4" :disabled="saving">
              Xác nhận ghi nhận vi phạm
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

const mucDo = ref("MatSach");
const tiLeHuHao = ref(10);
const ghiChu = ref("");
const saving = ref(false);
const errorMsg = ref("");

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => props.borrow,
  (val) => {
    if (val) {
      mucDo.value = "MatSach";
      tiLeHuHao.value = 10;
      ghiChu.value = "";
      errorMsg.value = "";
    }
  }
);

// Gửi mức độ và thông tin mất hoặc hỏng của phiếu mượn. Dùng trong LossDamageModal.
async function submitReport() {
  saving.value = true;
  errorMsg.value = "";
  try {
    await borrowService.reportLossOrDamage(props.borrow.MaPhieuMuon, {
      mucDo: mucDo.value,
      tiLeHuHao: mucDo.value === "HuHao" ? tiLeHuHao.value : 0,
      ghiChu: ghiChu.value,
    });
    emit("done");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể xử lý sự cố.";
  } finally {
    saving.value = false;
  }
}
</script>

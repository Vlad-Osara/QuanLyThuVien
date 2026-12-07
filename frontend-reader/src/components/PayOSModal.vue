<!-- Hộp thoại mã QR thanh toán do ViolationsView mở từ dữ liệu PayOS. -->
<template>
  <div v-if="paymentData" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.6);">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            <i class="fa-solid fa-qrcode me-2"></i>Thanh toán PayOS ({{ paymentData.maViPham }})
          </h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>
        <div class="modal-body p-4 text-center">
          <div class="mb-2 small text-muted">Mã đơn hàng PayOS: <strong>{{ paymentData.orderCode }}</strong></div>
          <div class="fs-4 fw-bold text-primary mb-3">
            {{ Number(paymentData.amount || 0).toLocaleString("vi-VN") }} VNĐ
          </div>

          <div v-if="qrDataUrl" class="d-inline-block p-3 bg-white border border-primary-subtle rounded-4 shadow-sm mb-3">
            <img :src="qrDataUrl" alt="PayOS QR" width="220" height="220" />
          </div>

          <div v-if="paymentData.accountNumber" class="bg-light rounded-3 p-3 text-start small mb-3 border">
            <div><strong>Số tài khoản:</strong> {{ paymentData.accountNumber }}</div>
            <div><strong>Chủ tài khoản:</strong> {{ paymentData.accountName }}</div>
          </div>

          <p class="small text-muted mb-3">
            Quét mã QR bằng ứng dụng ngân hàng bất kỳ hoặc mở trang thanh toán PayOS. Trạng thái sẽ tự động cập nhật sau khi webhook xác nhận.
          </p>

          <div class="d-flex flex-column gap-2">
            <a
              v-if="paymentData.checkoutUrl"
              :href="paymentData.checkoutUrl"
              target="_blank"
              class="btn lib-btn-primary"
            >
              <i class="fa-solid fa-arrow-up-right-from-square me-1"></i> Mở trang thanh toán PayOS
            </a>
            <button class="btn lib-btn-outline" @click="$emit('refresh')">
              <i class="fa-solid fa-rotate me-1"></i> Kiểm tra lại trạng thái thanh toán
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import QRCode from "qrcode";

const props = defineProps({
  paymentData: { type: Object, default: null },
});

defineEmits(["close", "refresh"]);

const qrDataUrl = ref("");

// Tạo lại mã QR khi dữ liệu thanh toán thay đổi.
watch(
  () => props.paymentData,
  async (val) => {
    if (val?.qrCode) {
      try {
        qrDataUrl.value = await QRCode.toDataURL(val.qrCode, { width: 220, margin: 1 });
      } catch {
        qrDataUrl.value = "";
      }
    } else {
      qrDataUrl.value = "";
    }
  },
  { immediate: true }
);
</script>

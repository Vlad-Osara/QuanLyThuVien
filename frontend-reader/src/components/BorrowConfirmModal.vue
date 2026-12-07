<!-- Bước xác nhận yêu cầu mượn do HomeView mở cho sách đang chọn. -->
<template>
  <div
    v-if="book"
    class="modal fade show d-block"
    tabindex="-1"
    style="background: rgba(15, 23, 42, 0.6)"
  >
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="row g-0">
          <!-- Cột trái xanh dương đậm -->
          <div
            class="col-md-5 text-white p-4 d-flex flex-column justify-content-between"
            style="
              background: linear-gradient(
                160deg,
                #07142b 0%,
                #103266 60%,
                #1d4ed8 100%
              );
            "
          >
            <div>
              <span class="badge bg-info text-dark mb-2"
                >XÁC THỰC THÔNG TIN</span
              >
              <h4 class="fw-bold mb-3">Xác nhận đăng ký mượn sách</h4>
              <div
                class="book-cover-box mb-3"
                style="height: 170px; background: rgba(255, 255, 255, 0.1)"
              >
                <img
                  v-if="book.HinhAnh"
                  :src="book.HinhAnh"
                  :alt="book.TenSach"
                />
                <i v-else class="fa-solid fa-book fa-3x text-info"></i>
              </div>
            </div>

            <div>
              <div class="small text-info text-uppercase fw-semibold">
                Tựa sách
              </div>
              <div class="fw-bold fs-5 mb-1">{{ book.TenSach }}</div>
              <div class="small text-light opacity-75 mb-2">
                Tác giả: {{ book.TacGia }}
              </div>
              <div class="d-flex flex-wrap gap-1">
                <span class="badge bg-light text-dark">{{ book.MaSach }}</span>
                <span class="badge bg-info text-dark">{{ book.MaNXB }}</span>
              </div>
            </div>
          </div>

          <!-- Cột phải form xác nhận -->
          <div class="col-md-7 p-4 bg-white">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h6 class="fw-bold text-primary-emphasis mb-0">
                Thông tin phiếu mượn
              </h6>
              <button
                type="button"
                class="btn-close"
                @click="$emit('close')"
              ></button>
            </div>

            <div
              class="bg-primary bg-opacity-10 border border-primary-subtle rounded-3 p-3 small mb-3"
            >
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Thời hạn nhận sách:</span>
                <strong>03 ngày kể từ lúc duyệt</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Thời hạn mượn:</span>
                <strong>14 ngày kể từ khi nhận sách</strong>
              </div>
              <div class="d-flex justify-content-between">
                <span class="text-muted">Địa điểm nhận:</span>
                <strong>Quầy Thư viện ĐH Cần Thơ</strong>
              </div>
            </div>

            <div class="mb-3">
              <div class="small text-muted fw-semibold mb-1">
                Thông tin độc giả đăng ký
              </div>
              <div class="border rounded-3 p-2 bg-light small">
                <div class="fw-bold text-dark">{{ readerName }}</div>
                <div class="text-muted">
                  Mã thẻ: {{ user?.MaDocGia }} • SĐT:
                  {{ user?.DienThoai || "Chưa cập nhật" }}
                </div>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold"
                >Ghi chú (nếu có)</label
              >
              <input
                v-model="note"
                type="text"
                class="form-control"
                placeholder="Đăng ký mượn trực tuyến"
              />
            </div>

            <div class="form-check mb-3">
              <input
                id="agreeRules"
                v-model="agreed"
                class="form-check-input"
                type="checkbox"
              />
              <label for="agreeRules" class="form-check-label small">
                Tôi đã đọc và đồng ý với nội quy thư viện (tối đa 03 phiếu đang
                lưu thông, bồi thường nếu mất/hư hỏng).
              </label>
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small">
              {{ errorMsg }}
            </div>

            <div class="d-flex justify-content-end gap-2 mt-3">
              <button class="btn btn-light border" @click="$emit('close')">
                Hủy bỏ
              </button>
              <button
                class="btn lib-btn-primary px-4"
                :disabled="!agreed || submitting"
                @click="submitBorrow"
              >
                <i
                  v-if="submitting"
                  class="fa-solid fa-spinner fa-spin me-1"
                ></i>
                Gửi yêu cầu mượn
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import borrowService from "@/services/borrow.service";

const props = defineProps({
  book: { type: Object, default: null },
  user: { type: Object, default: null },
});

const emit = defineEmits(["close", "submitted"]);

const note = ref("Đăng ký mượn trực tuyến");
const agreed = ref(false);
const submitting = ref(false);
const errorMsg = ref("");

// Lấy tên độc giả để hiển thị ở bước xác nhận mượn. Dùng trong BorrowConfirmModal.
const readerName = computed(() => {
  if (!props.user) return "";
  return `${props.user.HoLot || ""} ${props.user.Ten || ""}`.trim();
});

// Gửi yêu cầu mượn sách từ hộp thoại xác nhận. Dùng trong BorrowConfirmModal.
async function submitBorrow() {
  errorMsg.value = "";
  submitting.value = true;
  try {
    const res = await borrowService.create({
      MaSach: props.book.MaSach,
      GhiChu: note.value,
    });
    emit("submitted", res);
  } catch (err) {
    errorMsg.value =
      err.response?.data?.message || "Không thể gửi yêu cầu mượn sách.";
  } finally {
    submitting.value = false;
  }
}
</script>

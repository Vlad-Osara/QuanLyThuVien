<!-- Hộp thoại chi tiết sách dùng trong HomeView trước khi độc giả chọn mượn. -->
<template>
  <div v-if="book" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            <i class="fa-solid fa-book-open me-2"></i>Chi tiết đầu sách
          </h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>
        <div class="modal-body p-4">
          <div class="row g-4">
            <div class="col-md-4">
              <div class="book-cover-box" style="height: 260px;">
                <img v-if="book.HinhAnh" :src="book.HinhAnh" :alt="book.TenSach" />
                <div v-else class="text-center text-primary p-3">
                  <i class="fa-solid fa-book fa-4x mb-2"></i>
                  <div class="small fw-semibold">{{ book.MaSach }}</div>
                </div>
              </div>
            </div>
            <div class="col-md-8">
              <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <span class="badge bg-primary-subtle text-primary-emphasis">{{ book.MaSach }}</span>
                <span
                  class="badge"
                  :class="book.SoQuyen > 0 ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'"
                >
                  {{ book.SoQuyen > 0 ? `Còn ${book.SoQuyen} cuốn trong kho` : "Tạm hết sách" }}
                </span>
              </div>
              <h4 class="fw-bold text-dark mb-2">{{ book.TenSach }}</h4>
              <p class="text-primary fw-semibold mb-3">Tác giả: {{ book.TacGia }}</p>
              <div class="row g-2 small mb-3">
                <div class="col-6"><strong>Thể loại:</strong> {{ book.TenTheLoai }}</div>
                <div class="col-6"><strong>Nhà xuất bản:</strong> {{ book.TenNXB }}</div>
                <div class="col-6"><strong>Năm xuất bản:</strong> {{ book.NamXuatBan }}</div>
                <div class="col-6"><strong>Đơn giá bồi thường:</strong> {{ Number(book.DonGia || 0).toLocaleString("vi-VN") }} VNĐ</div>
              </div>
              <div class="bg-light rounded-3 p-3 border">
                <div class="small fw-bold text-secondary mb-1">Tóm tắt nội dung</div>
                <p class="small mb-0 text-dark">{{ book.MoTa || "Chưa có mô tả chi tiết cho đầu sách này." }}</p>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer bg-light">
          <button class="btn btn-outline-secondary" @click="$emit('close')">Đóng</button>
          <button
            v-if="isLoggedInReader && book.SoQuyen > 0"
            class="btn lib-btn-primary"
            @click="$emit('borrow', book)"
          >
            <i class="fa-solid fa-paper-plane me-1"></i> Đăng ký mượn sách
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  book: { type: Object, default: null },
  isLoggedInReader: { type: Boolean, default: false },
});

defineEmits(["close", "borrow"]);
</script>

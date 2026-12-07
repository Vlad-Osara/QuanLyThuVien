<!-- Thẻ tóm tắt sách dùng trong HomeView, phát sự kiện xem chi tiết hoặc mượn. -->
<template>
  <div class="lib-card h-100 d-flex flex-column p-3">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <span
        class="badge rounded-pill"
        :class="book.SoQuyen > 0 ? 'bg-primary-subtle text-primary-emphasis border border-primary-subtle' : 'bg-danger-subtle text-danger-emphasis'"
      >
        <i class="fa-solid me-1" :class="book.SoQuyen > 0 ? 'fa-circle-check' : 'fa-circle-xmark'"></i>
        {{ book.SoQuyen > 0 ? `Còn ${book.SoQuyen} cuốn` : "Hết sách" }}
      </span>
      <small class="text-muted fw-semibold">{{ book.MaSach }}</small>
    </div>

    <div class="book-cover-box mb-3 cursor-pointer" @click="$emit('view-detail', book)">
      <img v-if="book.HinhAnh" :src="book.HinhAnh" :alt="book.TenSach" />
      <div v-else class="text-center text-primary opacity-75 px-3">
        <i class="fa-solid fa-book fa-3x mb-2"></i>
        <div class="small fw-semibold">{{ book.TenTheLoai }}</div>
      </div>
    </div>

    <div class="flex-grow-1">
      <h6
        class="fw-bold text-dark mb-1"
        style="cursor: pointer; line-height: 1.35;"
        @click="$emit('view-detail', book)"
      >
        {{ book.TenSach }}
      </h6>
      <div class="small text-primary fw-semibold mb-1">{{ book.TacGia }}</div>
      <div class="small text-muted">{{ book.TenNXB }}</div>
      <div class="small text-secondary">{{ book.TenTheLoai }}</div>
    </div>

    <div class="d-flex justify-content-between align-items-center border-top border-bottom py-2 my-2 small">
      <span>NĂM XB: <strong>{{ book.NamXuatBan }}</strong></span>
      <span>ĐƠN GIÁ: <strong class="text-primary">{{ formatPrice(book.DonGia) }} đ</strong></span>
    </div>

    <div class="d-flex gap-2">
      <button class="btn btn-light border btn-sm" title="Xem chi tiết" @click="$emit('view-detail', book)">
        <i class="fa-regular fa-eye"></i>
      </button>
      <button
        v-if="book.SoQuyen > 0"
        class="btn lib-btn-primary btn-sm flex-grow-1 d-flex justify-content-between align-items-center px-3"
        @click="$emit('borrow', book)"
      >
        <span>Đăng ký mượn sách</span>
        <i class="fa-solid fa-arrow-up-right-from-square small"></i>
      </button>
      <button v-else class="btn btn-secondary btn-sm flex-grow-1" disabled>
        <i class="fa-regular fa-clock me-1"></i> Tạm hết sách trong kho
      </button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  book: { type: Object, required: true },
});

defineEmits(["view-detail", "borrow"]);

// Định dạng giá sách để hiển thị trên thẻ sách. Dùng trong BookCard.
function formatPrice(val) {
  return Number(val || 0).toLocaleString("vi-VN");
}
</script>

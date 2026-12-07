<!-- Màn hình StaffBooksSearch được Vue Router hiển thị tại /books. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Kho học liệu thư viện</div>
        <h3 class="fw-bold mb-0">Tra cứu đầu sách</h3>
      </div>
    </div>

    <div class="lib-card p-3 mb-4">
      <form class="row g-2" @submit.prevent="fetchBooks(1)">
        <div class="col-md-5">
          <input v-model="filters.q" type="text" class="form-control" placeholder="Tên sách, tác giả, mã sách..." />
        </div>
        <div class="col-md-3">
          <select v-model="filters.maTheLoai" class="form-select" @change="fetchBooks(1)">
            <option value="">Tất cả thể loại</option>
            <option v-for="c in categories" :key="c.MaTheLoai" :value="c.MaTheLoai">{{ c.TenTheLoai }}</option>
          </select>
        </div>
        <div class="col-md-2">
          <select v-model="filters.maNXB" class="form-select" @change="fetchBooks(1)">
            <option value="">Tất cả NXB</option>
            <option v-for="p in publishers" :key="p.MaNXB" :value="p.MaNXB">{{ p.TenNXB }}</option>
          </select>
        </div>
        <div class="col-md-2 d-grid">
          <button type="submit" class="btn lib-btn-primary">Tìm kiếm</button>
        </div>
      </form>
    </div>

    <div class="row g-3">
      <div v-for="book in books" :key="book.MaSach" class="col-md-6 col-lg-4">
        <div class="lib-card h-100 p-3 d-flex flex-column">
          <div class="d-flex justify-content-between mb-2">
            <span class="badge" :class="book.SoQuyen > 0 ? 'bg-primary-subtle text-primary-emphasis' : 'bg-danger-subtle text-danger-emphasis'">
              {{ book.SoQuyen > 0 ? `Còn ${book.SoQuyen} cuốn` : "Hết sách" }}
            </span>
            <small class="text-muted fw-semibold">{{ book.MaSach }}</small>
          </div>
          <div class="rounded-3 bg-primary-subtle d-flex align-items-center justify-content-center mb-3 overflow-hidden" style="height: 160px;">
            <img v-if="book.HinhAnh" :src="book.HinhAnh" :alt="book.TenSach" class="w-100 h-100 object-fit-cover" />
            <i v-else class="fa-solid fa-book fa-3x text-primary"></i>
          </div>
          <h6 class="fw-bold mb-1">{{ book.TenSach }}</h6>
          <div class="small text-primary fw-semibold">{{ book.TacGia }}</div>
          <div class="small text-muted">{{ book.TenNXB }} • {{ book.TenTheLoai }}</div>
          <div class="mt-auto pt-2 border-top d-flex justify-content-between small">
            <span>Năm XB: <strong>{{ book.NamXuatBan }}</strong></span>
            <span>Đơn giá: <strong class="text-primary">{{ Number(book.DonGia || 0).toLocaleString("vi-VN") }} đ</strong></span>
          </div>
        </div>
      </div>
    </div>

    <nav v-if="pagination.totalPages > 1" class="mt-4 d-flex justify-content-center">
      <ul class="pagination pagination-sm mb-0">
        <li v-for="p in pagination.totalPages" :key="p" class="page-item" :class="{ active: p === pagination.page }">
          <button class="page-link" @click="fetchBooks(p)">{{ p }}</button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import bookService from "@/services/book.service";
import publisherService from "@/services/publisher.service";
import categoryService from "@/services/category.service";

const books = ref([]);
const publishers = ref([]);
const categories = ref([]);
const filters = reactive({ q: "", maTheLoai: "", maNXB: "" });
const pagination = reactive({ page: 1, totalPages: 1 });

// Tải một trang danh mục sách theo bộ lọc hiện tại. Dùng trong StaffBooksSearchView.
async function fetchBooks(page = 1) {
  const res = await bookService.search({ ...filters, page, limit: 12 });
  books.value = res.items || [];
  pagination.page = res.page || 1;
  pagination.totalPages = res.totalPages || 1;
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(async () => {
  const [pubs, cats] = await Promise.all([publisherService.list(), categoryService.list()]);
  publishers.value = pubs;
  categories.value = cats;
  await fetchBooks(1);
});
</script>

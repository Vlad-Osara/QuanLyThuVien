<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Quản lý kho thư viện</div>
        <h3 class="fw-bold mb-0">Danh Mục Đầu Sách &amp; Tồn Kho</h3>
      </div>
      <div class="d-flex gap-2">
        <button class="btn lib-btn-primary btn-sm px-3" @click="openCreate">
          <i class="fa-solid fa-plus me-1"></i> Thêm sách mới
        </button>
        <button class="btn btn-light border btn-sm" @click="fetchBooks(pagination.page)">
          <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
        </button>
      </div>
    </div>

    <div class="lib-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-md-5">
          <input
            v-model="filters.q"
            type="text"
            class="form-control form-control-sm"
            placeholder="Lọc theo tên sách, tác giả, mã sách..."
            @keyup.enter="fetchBooks(1)"
          />
        </div>
        <div class="col-md-3">
          <select v-model="filters.maTheLoai" class="form-select form-select-sm" @change="fetchBooks(1)">
            <option value="">Tất cả thể loại</option>
            <option v-for="c in categories" :key="c.MaTheLoai" :value="c.MaTheLoai">{{ c.TenTheLoai }}</option>
          </select>
        </div>
        <div class="col-md-2">
          <div class="btn-group btn-group-sm w-100">
            <button class="btn" :class="!showDeleted ? 'lib-btn-primary' : 'btn-light border'" @click="toggleDeleted(false)">
              Đang hoạt động
            </button>
            <button class="btn" :class="showDeleted ? 'lib-btn-primary' : 'btn-light border'" @click="toggleDeleted(true)">
              Đã xóa mềm
            </button>
          </div>
        </div>
        <div class="col-md-2 text-end small text-muted">
          Tổng đầu sách: <strong>{{ overview.totalTitles }}</strong> • Trong kho: <strong>{{ overview.totalCopies }}</strong>
        </div>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">{{ toastMsg }}</div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <div class="lib-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Bìa</th>
              <th>Mã sách</th>
              <th>Tên sách &amp; Tác giả</th>
              <th>NXB / Thể loại</th>
              <th>Năm XB / Đơn giá</th>
              <th>Tồn kho</th>
              <th class="text-end">Hành động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in books" :key="b.MaSach">
              <td>
                <img v-if="b.HinhAnh" :src="b.HinhAnh" alt="Cover" class="rounded" width="40" height="54" style="object-fit: cover;" />
                <div v-else class="bg-primary-subtle text-primary rounded d-flex align-items-center justify-content-center" style="width: 40px; height: 54px;">
                  <i class="fa-solid fa-book"></i>
                </div>
              </td>
              <td class="fw-bold">{{ b.MaSach }}</td>
              <td>
                <div class="fw-bold text-dark">{{ b.TenSach }}</div>
                <div class="text-muted">{{ b.TacGia }}</div>
              </td>
              <td>
                <div><strong>NXB:</strong> {{ b.TenNXB }}</div>
                <div class="text-muted"><strong>TL:</strong> {{ b.TenTheLoai }}</div>
              </td>
              <td>
                <div>{{ b.NamXuatBan }}</div>
                <div class="fw-semibold text-primary">{{ Number(b.DonGia || 0).toLocaleString("vi-VN") }} đ</div>
              </td>
              <td>
                <span class="badge" :class="b.SoQuyen > 0 ? 'bg-primary-subtle text-primary-emphasis' : 'bg-danger-subtle text-danger-emphasis'">
                  {{ b.SoQuyen }} cuốn
                </span>
              </td>
              <td class="text-end">
                <template v-if="!showDeleted">
                  <button class="btn btn-light border btn-sm me-1" @click="openEdit(b)">Sửa</button>
                  <button class="btn btn-outline-danger btn-sm" @click="softDelete(b)">Xóa</button>
                </template>
                <template v-else>
                  <button class="btn lib-btn-primary btn-sm" @click="restoreBook(b)">Khôi phục</button>
                </template>
              </td>
            </tr>
            <tr v-if="books.length === 0">
              <td colspan="7" class="text-center py-4 text-muted">Không có dữ liệu đầu sách.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <nav v-if="pagination.totalPages > 1" class="mt-3 d-flex justify-content-center">
      <ul class="pagination pagination-sm mb-0">
        <li v-for="p in pagination.totalPages" :key="p" class="page-item" :class="{ active: p === pagination.page }">
          <button class="page-link" @click="fetchBooks(p)">{{ p }}</button>
        </li>
      </ul>
    </nav>

    <BookFormModal
      :visible="modalVisible"
      :book="editingBook"
      :publishers="publishers"
      :categories="categories"
      @close="modalVisible = false"
      @saved="onSaved"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import bookService from "@/services/book.service";
import publisherService from "@/services/publisher.service";
import categoryService from "@/services/category.service";
import BookFormModal from "@/components/BookFormModal.vue";

const books = ref([]);
const publishers = ref([]);
const categories = ref([]);
const showDeleted = ref(false);
const modalVisible = ref(false);
const editingBook = ref(null);
const toastMsg = ref("");
const errorMsg = ref("");

const filters = reactive({ q: "", maTheLoai: "" });
const overview = reactive({ totalTitles: 0, totalCopies: 0 });
const pagination = reactive({ page: 1, totalPages: 1 });

async function fetchMeta() {
  const [pubs, cats] = await Promise.all([publisherService.list(), categoryService.list()]);
  publishers.value = pubs;
  categories.value = cats;
}

async function fetchBooks(page = 1) {
  const res = await bookService.search({
    ...filters,
    deleted: showDeleted.value,
    page,
    limit: 10,
  });
  books.value = res.items || [];
  pagination.page = res.page || 1;
  pagination.totalPages = res.totalPages || 1;
  if (res.overview) {
    overview.totalTitles = res.overview.totalTitles || 0;
    overview.totalCopies = res.overview.totalCopies || 0;
  }
}

function toggleDeleted(val) {
  showDeleted.value = val;
  fetchBooks(1);
}

function openCreate() {
  editingBook.value = null;
  modalVisible.value = true;
}

function openEdit(b) {
  editingBook.value = b;
  modalVisible.value = true;
}

async function onSaved() {
  modalVisible.value = false;
  toastMsg.value = "Lưu thông tin sách thành công.";
  await fetchBooks(pagination.page);
}

async function softDelete(b) {
  if (!window.confirm(`Xác nhận xóa mềm đầu sách "${b.TenSach}" (${b.MaSach})?`)) return;
  errorMsg.value = "";
  toastMsg.value = "";
  try {
    const res = await bookService.softDelete(b.MaSach);
    toastMsg.value = res.message;
    await fetchBooks(pagination.page);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể xóa sách.";
  }
}

async function restoreBook(b) {
  errorMsg.value = "";
  toastMsg.value = "";
  try {
    const res = await bookService.restore(b.MaSach);
    toastMsg.value = res.message;
    await fetchBooks(pagination.page);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể khôi phục sách.";
  }
}

onMounted(async () => {
  await fetchMeta();
  await fetchBooks(1);
});
</script>

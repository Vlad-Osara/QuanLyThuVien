<!-- Màn hình Home được Vue Router hiển thị. -->
<template>
  <div>
    <!-- Hero Banner -->
    <section class="lib-hero mb-4">
      <div class="row align-items-center g-4">
        <div class="col-lg-8">
          <span
            class="badge bg-info text-dark fw-bold px-3 py-2 rounded-pill mb-3"
          >
            <i class="fa-solid fa-graduation-cap me-1"></i> THƯ VIỆN ĐẠI HỌC CẦN
            THƠ
          </span>
          <h1 class="display-6 fw-bold mb-2">
            Nguồn học liệu <span class="text-info">phong phú bậc nhất</span>
          </h1>
          <p class="lead fs-6 text-light opacity-75 mb-4">
            Hệ thống quản lý ấn bản học thuật, giáo trình chuẩn hóa và tư liệu
            nghiên cứu. Tra cứu tồn kho theo thời gian thực và đăng ký mượn sách
            trực tuyến nhanh chóng.
          </p>
          <div class="d-flex flex-wrap gap-3">
            <div class="lib-hero-stat">
              <div class="fs-4 fw-bold text-info">
                {{ overview.totalTitles }}
              </div>
              <div class="small text-light opacity-75">ĐẦU SÁCH</div>
            </div>
            <div class="lib-hero-stat">
              <div class="fs-4 fw-bold text-info">
                {{ overview.availableTitles }}
              </div>
              <div class="small text-light opacity-75">SẴN SÀNG MƯỢN</div>
            </div>
            <div class="lib-hero-stat">
              <div class="fs-4 fw-bold text-info">03</div>
              <div class="small text-light opacity-75">HẠN MỨC / ĐỘC GIẢ</div>
            </div>
          </div>
        </div>
        <div class="col-lg-4 d-none d-lg-flex justify-content-end">
          <div
            class="p-4 rounded-4 text-center"
            style="
              background: rgba(255, 255, 255, 0.08);
              border: 1px solid rgba(191, 219, 254, 0.25);
            "
          >
            <i class="fa-solid fa-books fa-4x text-info mb-2"></i>
            <i
              class="fa-solid fa-book-bookmark fa-4x text-info mb-3 d-block"
            ></i>
            <div class="fw-semibold">Tra cứu &amp; Mượn trực tuyến</div>
            <div class="small text-light opacity-75">
              Mở cửa phục vụ Thứ 2 – Thứ 7
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Thanh tìm kiếm chính -->
    <div class="lib-card p-3 mb-4">
      <form class="row g-2 align-items-center" @submit.prevent="applyFilters">
        <div class="col-md-10">
          <div class="input-group">
            <span class="input-group-text bg-white border-end-0 text-primary">
              <i class="fa-solid fa-magnifying-glass"></i>
            </span>
            <input
              v-model="filters.q"
              type="text"
              class="form-control border-start-0"
              placeholder="Tìm theo tên sách, tác giả, mã sách hoặc mô tả..."
            />
          </div>
        </div>
        <div class="col-md-2 d-grid">
          <button type="submit" class="btn lib-btn-primary">
            <i class="fa-solid fa-search me-1"></i> Tìm kiếm
          </button>
        </div>
      </form>
    </div>

    <div
      v-if="toastMsg"
      class="alert alert-success alert-dismissible fade show shadow-sm"
    >
      <i class="fa-solid fa-circle-check me-2"></i>{{ toastMsg }}
      <button type="button" class="btn-close" @click="toastMsg = ''"></button>
    </div>

    <div class="row g-4">
      <!-- Sidebar bộ lọc -->
      <aside class="col-lg-3">
        <div class="lib-card p-3">
          <div
            class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
          >
            <span class="fw-bold text-primary-emphasis">
              <i class="fa-solid fa-sliders me-1 text-primary"></i> Lọc sách
            </span>
            <button
              class="btn btn-link btn-sm p-0 text-decoration-none"
              @click="resetFilters"
            >
              Đặt lại
            </button>
          </div>

          <div class="mb-3">
            <label class="form-label small fw-semibold">Nhà xuất bản</label>
            <select
              v-model="filters.maNXB"
              class="form-select form-select-sm"
              @change="applyFilters"
            >
              <option value="">Tất cả NXB</option>
              <option
                v-for="pub in publishers"
                :key="pub.MaNXB"
                :value="pub.MaNXB"
              >
                {{ pub.TenNXB }}
              </option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label small fw-semibold">Thể loại</label>
            <select
              v-model="filters.maTheLoai"
              class="form-select form-select-sm"
              @change="applyFilters"
            >
              <option value="">Tất cả thể loại</option>
              <option
                v-for="cat in categories"
                :key="cat.MaTheLoai"
                :value="cat.MaTheLoai"
              >
                {{ cat.TenTheLoai }}
              </option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label small fw-semibold">Khoảng giá</label>
            <select
              v-model="filters.priceRange"
              class="form-select form-select-sm"
              @change="applyFilters"
            >
              <option value="">Tất cả mức giá</option>
              <option value="lt50">Dưới 50.000 đ</option>
              <option value="50to100">50.000 đ – 100.000 đ</option>
              <option value="gt100">Trên 100.000 đ</option>
            </select>
          </div>

          <div class="form-check">
            <input
              id="inStockCheck"
              v-model="filters.inStockOnly"
              class="form-check-input"
              type="checkbox"
              @change="applyFilters"
            />
            <label
              for="inStockCheck"
              class="form-check-label small fw-semibold"
            >
              Chỉ sách còn trong kho
            </label>
          </div>
        </div>
      </aside>

      <!-- Danh sách sách (tối đa 12 đầu sách / trang) -->
      <section class="col-lg-9">
        <div
          class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2"
        >
          <div>
            <div class="small text-primary fw-bold text-uppercase">
              Danh mục sách
            </div>
            <div class="small text-muted">
              Hiển thị <strong>{{ books.length }}</strong> trên tổng số
              <strong>{{ pagination.total }}</strong> đầu sách
            </div>
          </div>
          <button
            class="btn btn-light border btn-sm"
            @click="fetchBooks(pagination.page)"
          >
            <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
          </button>
        </div>

        <div v-if="loading" class="lib-card p-5 text-center text-primary">
          <i class="fa-solid fa-spinner fa-spin fa-2x mb-2"></i>
          <div>Đang tải danh mục sách...</div>
        </div>

        <div
          v-else-if="books.length === 0"
          class="lib-card p-5 text-center text-muted"
        >
          <i
            class="fa-regular fa-folder-open fa-3x mb-2 text-primary opacity-50"
          ></i>
          <div class="fw-semibold">Không tìm thấy đầu sách phù hợp.</div>
          <button class="btn lib-btn-outline btn-sm mt-3" @click="resetFilters">
            Xóa bộ lọc
          </button>
        </div>

        <div v-else class="row g-3">
          <div
            v-for="book in books"
            :key="book.MaSach"
            class="col-md-6 col-xl-4"
          >
            <BookCard
              :book="book"
              @view-detail="selectedBookDetail = $event"
              @borrow="openBorrowModal"
            />
          </div>
        </div>

        <!-- Phân trang -->
        <nav
          v-if="pagination.totalPages > 1"
          class="mt-4 d-flex justify-content-center"
        >
          <ul class="pagination pagination-sm mb-0">
            <li class="page-item" :class="{ disabled: pagination.page <= 1 }">
              <button
                class="page-link"
                @click="fetchBooks(pagination.page - 1)"
              >
                Trước
              </button>
            </li>
            <li
              v-for="p in pagination.totalPages"
              :key="p"
              class="page-item"
              :class="{ active: p === pagination.page }"
            >
              <button class="page-link" @click="fetchBooks(p)">{{ p }}</button>
            </li>
            <li
              class="page-item"
              :class="{ disabled: pagination.page >= pagination.totalPages }"
            >
              <button
                class="page-link"
                @click="fetchBooks(pagination.page + 1)"
              >
                Sau
              </button>
            </li>
          </ul>
        </nav>
      </section>
    </div>

    <BookDetailModal
      :book="selectedBookDetail"
      :is-logged-in-reader="authStore.isAuthenticated"
      @close="selectedBookDetail = null"
      @borrow="openBorrowModal"
    />

    <BorrowConfirmModal
      :book="selectedBorrowBook"
      :user="authStore.user"
      @close="selectedBorrowBook = null"
      @submitted="onBorrowSubmitted"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import bookService from "@/services/book.service";
import BookCard from "@/components/BookCard.vue";
import BookDetailModal from "@/components/BookDetailModal.vue";
import BorrowConfirmModal from "@/components/BorrowConfirmModal.vue";

const authStore = useAuthStore();
const router = useRouter();
const books = ref([]);
const publishers = ref([]);
const categories = ref([]);
const loading = ref(false);
const toastMsg = ref("");
const selectedBookDetail = ref(null);
const selectedBorrowBook = ref(null);

const overview = reactive({
  totalTitles: 0,
  availableTitles: 0,
});

const filters = reactive({
  q: "",
  maNXB: "",
  maTheLoai: "",
  priceRange: "",
  inStockOnly: false,
});

const pagination = reactive({
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
});

// Tải dữ liệu thể loại và nhà xuất bản cho danh mục độc giả. Dùng trong HomeView.
async function fetchCatalogMeta() {
  try {
    const [pubs, cats] = await Promise.all([
      bookService.getPublishers(),
      bookService.getCategories(),
    ]);
    publishers.value = pubs;
    categories.value = cats;
  } catch {
    // ignore
  }
}

// Tải một trang danh mục sách theo bộ lọc hiện tại. Dùng trong HomeView.
async function fetchBooks(page = 1) {
  loading.value = true;
  try {
    const res = await bookService.search({
      ...filters,
      page,
      limit: pagination.limit,
    });
    books.value = res.items || [];
    pagination.page = res.page || 1;
    pagination.total = res.total || 0;
    pagination.totalPages = res.totalPages || 1;
    if (res.overview) {
      overview.totalTitles = res.overview.totalTitles || 0;
      overview.availableTitles = res.overview.availableTitles || 0;
    }
  } finally {
    loading.value = false;
  }
}

// Áp dụng bộ lọc và quay về trang đầu. Dùng trong HomeView.
function applyFilters() {
  fetchBooks(1);
}

// Xóa điều kiện lọc và tải lại dữ liệu. Dùng trong HomeView.
function resetFilters() {
  filters.q = "";
  filters.maNXB = "";
  filters.maTheLoai = "";
  filters.priceRange = "";
  filters.inStockOnly = false;
  fetchBooks(1);
}

// Mở bước xác nhận mượn cho sách vừa chọn. Dùng trong HomeView.
function openBorrowModal(book) {
  selectedBookDetail.value = null;
  if (!authStore.isAuthenticated) {
    router.push({ name: "login", query: { redirect: "/" } });
    return;
  }
  selectedBorrowBook.value = book;
}

// Xử lý kết quả gửi yêu cầu mượn từ hộp thoại. Dùng trong HomeView.
function onBorrowSubmitted(res) {
  selectedBorrowBook.value = null;
  toastMsg.value = `${res.message} Mã phiếu: ${res.borrow?.MaPhieuMuon}.`;
  fetchBooks(pagination.page);
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  fetchCatalogMeta();
  fetchBooks(1);
});
</script>

<!-- Màn hình ManagerBorrows được Vue Router hiển thị tại /manager/borrows. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Nghiệp vụ lưu thông</div>
        <h3 class="fw-bold mb-0">Quản Lý Mượn – Trả Sách &amp; Phê Duyệt</h3>
      </div>
      <button class="btn btn-light border btn-sm" @click="fetchBorrows(pagination.page)">
        <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
      </button>
    </div>

    <!-- 4 thẻ tóm tắt (Hình 31) -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 border-start border-4 border-primary">
          <div class="small text-muted fw-semibold">CHỜ XÉT DUYỆT</div>
          <div class="fs-4 fw-bold text-primary">{{ summary.choDuyet }} <span class="fs-6 fw-normal text-muted">đơn yêu cầu</span></div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 border-start border-4 border-info">
          <div class="small text-muted fw-semibold">CHỜ NHẬN / ĐANG MƯỢN</div>
          <div class="fs-4 fw-bold text-info">{{ summary.choNhan }} / {{ summary.dangMuon }}</div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 border-start border-4 border-danger">
          <div class="small text-muted fw-semibold">QUÁ HẠN TRẢ</div>
          <div class="fs-4 fw-bold text-danger">{{ summary.quaHan }} <span class="fs-6 fw-normal text-muted">cuốn quá hạn</span></div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 border-start border-4 border-secondary">
          <div class="small text-muted fw-semibold">ĐÃ HOÀN TẤT / LỊCH SỬ</div>
          <div class="fs-4 fw-bold text-dark">{{ summary.hoanTat }} <span class="fs-6 fw-normal text-muted">phiếu lưu trữ</span></div>
        </div>
      </div>
    </div>

    <!-- Bộ lọc tabs & tìm kiếm -->
    <div class="lib-card p-3 mb-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex flex-wrap gap-2">
          <button
            class="btn btn-sm px-3"
            :class="activeTab === 'ChoDuyet' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('ChoDuyet')"
          >
            Chờ duyệt <span class="badge bg-white text-primary ms-1">{{ summary.choDuyet }}</span>
          </button>
          <button
            class="btn btn-sm px-3"
            :class="activeTab === 'ChoNhan' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('ChoNhan')"
          >
            Chờ nhận <span class="badge bg-white text-primary ms-1">{{ summary.choNhan }}</span>
          </button>
          <button
            class="btn btn-sm px-3"
            :class="activeTab === 'DangMuon' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('DangMuon')"
          >
            Đang mượn <span class="badge bg-white text-primary ms-1">{{ summary.dangMuon }}</span>
          </button>
          <button
            class="btn btn-sm px-3"
            :class="activeTab === 'history' ? 'lib-btn-primary' : 'btn-light border'"
            @click="switchTab('history')"
          >
            Lịch sử
          </button>
        </div>

        <form class="d-flex gap-2" @submit.prevent="fetchBorrows(1)">
          <input
            v-model="searchQ"
            type="text"
            class="form-control form-control-sm"
            style="width: 240px;"
            placeholder="Lọc độc giả, mã sách, mã phiếu..."
          />
          <button type="submit" class="btn lib-btn-outline btn-sm">Lọc</button>
        </form>
      </div>
    </div>

    <div v-if="toastMsg" class="alert alert-success py-2 small">{{ toastMsg }}</div>
    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <!-- Bảng danh sách phiếu -->
    <div class="lib-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center text-primary">
        <i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải dữ liệu phiếu mượn...
      </div>
      <div v-else-if="borrows.length === 0" class="p-5 text-center text-muted">
        Không có phiếu mượn nào trong mục này.
      </div>
      <div v-else class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Độc giả</th>
              <th>Sách mượn</th>
              <th>Ngày ĐK / Mượn</th>
              <th>Hạn nhận / Hạn trả</th>
              <th>Trạng thái</th>
              <th>Ghi chú</th>
              <th class="text-end">Hành động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in borrows" :key="b.MaPhieuMuon">
              <td>
                <div class="fw-bold text-dark">{{ b.TenDocGia }}</div>
                <div class="text-muted">{{ b.MaDocGia }} • {{ b.DienThoaiDocGia || b.EmailDocGia }}</div>
              </td>
              <td>
                <div class="fw-bold text-dark">{{ b.TenSach }}</div>
                <div class="text-muted">
                  {{ b.MaPhieuMuon }} • {{ b.MaSach }} • {{ Number(b.DonGia || 0).toLocaleString("vi-VN") }} đ
                </div>
              </td>
              <td>
                <div>ĐK: {{ formatDate(b.NgayDangKy) }}</div>
                <div v-if="b.NgayMuon" class="text-primary">Giao: {{ formatDate(b.NgayMuon) }}</div>
              </td>
              <td>
                <div v-if="b.TrangThai === 'ChoNhan'" class="text-primary fw-semibold">
                  Nhận trước: {{ formatDate(b.HanNhan) }}
                </div>
                <div v-else-if="b.NgayHenTra" :class="isOverdue(b) ? 'text-danger fw-bold' : ''">
                  Hạn trả: {{ formatDate(b.NgayHenTra) }}
                </div>
                <span v-else class="text-muted">—</span>
              </td>
              <td>
                <span class="badge bg-primary-subtle text-primary-emphasis">{{ statusLabel(b.TrangThai) }}</span>
              </td>
              <td>{{ b.GhiChu || "—" }}</td>
              <td class="text-end">
                <div v-if="b.TrangThai === 'ChoDuyet'" class="d-flex justify-content-end gap-1">
                  <button class="btn lib-btn-primary btn-sm" @click="approveBorrow(b)">Duyệt</button>
                  <button class="btn btn-outline-danger btn-sm" @click="rejectTarget = b">Từ chối</button>
                </div>
                <div v-else-if="b.TrangThai === 'ChoNhan'" class="d-flex justify-content-end gap-1">
                  <button class="btn btn-success btn-sm" @click="deliverBorrow(b)">Xác nhận giao sách</button>
                </div>
                <div v-else-if="b.TrangThai === 'DangMuon'" class="d-flex justify-content-end gap-1">
                  <button class="btn lib-btn-primary btn-sm" @click="returnTarget = b">Trả sách</button>
                  <button class="btn btn-outline-danger btn-sm" @click="lossTarget = b">Mất/Hư hao</button>
                </div>
                <span v-else class="text-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <RejectBorrowModal :borrow="rejectTarget" @close="rejectTarget = null" @done="onModalDone('Đã từ chối phiếu mượn.')" />
    <LossDamageModal :borrow="lossTarget" @close="lossTarget = null" @done="onModalDone('Đã xử lý mất/hư hao và ghi nhận vi phạm.')" />
    <ReturnBorrowModal :borrow="returnTarget" @close="returnTarget = null" @done="onModalDone" />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import borrowService from "@/services/borrow.service";
import RejectBorrowModal from "@/components/RejectBorrowModal.vue";
import LossDamageModal from "@/components/LossDamageModal.vue";
import ReturnBorrowModal from "@/components/ReturnBorrowModal.vue";

const activeTab = ref("ChoDuyet");
const searchQ = ref("");
const borrows = ref([]);
const loading = ref(false);
const toastMsg = ref("");
const errorMsg = ref("");
const rejectTarget = ref(null);
const lossTarget = ref(null);
const returnTarget = ref(null);

const summary = reactive({ choDuyet: 0, choNhan: 0, dangMuon: 0, quaHan: 0, hoanTat: 0 });
const pagination = reactive({ page: 1, totalPages: 1 });

// Tải phiếu mượn cho tab hiện hành. Dùng trong ManagerBorrowsView.
async function fetchBorrows(page = 1) {
  loading.value = true;
  errorMsg.value = "";
  try {
    const res = await borrowService.listAll({
      status: activeTab.value,
      q: searchQ.value,
      page,
      limit: 20,
    });
    borrows.value = res.items || [];
    pagination.page = res.page || 1;
    pagination.totalPages = res.totalPages || 1;
    if (res.summary) Object.assign(summary, res.summary);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể tải danh sách phiếu mượn.";
  } finally {
    loading.value = false;
  }
}

// Đổi nhóm dữ liệu đang hiển thị và tải danh sách tương ứng. Dùng trong ManagerBorrowsView.
function switchTab(tab) {
  activeTab.value = tab;
  toastMsg.value = "";
  fetchBorrows(1);
}

// Gửi yêu cầu duyệt phiếu mượn đang chọn. Dùng trong ManagerBorrowsView.
async function approveBorrow(b) {
  toastMsg.value = "";
  errorMsg.value = "";
  try {
    const res = await borrowService.approve(b.MaPhieuMuon);
    toastMsg.value = res.message;
    await fetchBorrows(pagination.page);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể duyệt phiếu.";
  }
}

// Xác nhận giao sách cho phiếu đang chọn. Dùng trong ManagerBorrowsView.
async function deliverBorrow(b) {
  toastMsg.value = "";
  errorMsg.value = "";
  try {
    const res = await borrowService.deliver(b.MaPhieuMuon);
    toastMsg.value = res.message;
    await fetchBorrows(pagination.page);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể giao sách.";
  }
}

// Xử lý thông báo thành công từ hộp thoại và làm mới danh sách phiếu. Dùng trong ManagerBorrowsView.
async function onModalDone(msg) {
  rejectTarget.value = null;
  lossTarget.value = null;
  returnTarget.value = null;
  toastMsg.value = msg;
  await fetchBorrows(pagination.page);
}

// Kiểm tra phiếu có đang mượn và đã qua hạn trả hay không. Dùng trong ManagerBorrowsView.
function isOverdue(b) {
  return b.TrangThai === "DangMuon" && b.NgayHenTra && new Date() > new Date(b.NgayHenTra);
}

// Đổi mã trạng thái thành nhãn hiển thị. Dùng trong ManagerBorrowsView.
function statusLabel(st) {
  const map = {
    ChoDuyet: "Chờ duyệt",
    ChoNhan: "Chờ nhận",
    DangMuon: "Đang mượn",
    DaTra: "Đã trả",
    MatSach: "Mất sách",
    TuChoi: "Từ chối",
    DaHuy: "Đã hủy",
    HuHongHoanToan: "Hư hỏng hoàn toàn",
    HuHao: "Hư hao",
    NhanTre: "Nhận trễ",
  };
  return map[st] || st;
}

// Định dạng ngày để hiển thị trên giao diện. Dùng trong ManagerBorrowsView.
function formatDate(d) {
  return d ? new Date(d).toLocaleDateString("vi-VN") : "—";
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => fetchBorrows(1));
</script>

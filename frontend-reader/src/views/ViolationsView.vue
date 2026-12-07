<!-- Màn hình Violations được Vue Router hiển thị tại /violations. -->
<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Chế tài &amp; Bồi thường</div>
        <h3 class="fw-bold mb-0">Vi phạm của tôi</h3>
      </div>
      <div class="d-flex align-items-center gap-2">
        <select v-model="filterStatus" class="form-select form-select-sm" style="width: 210px;" @change="fetchViolations(1)">
          <option value="">Tất cả trạng thái</option>
          <option value="ChuaThanhToan">Chưa thanh toán</option>
          <option value="DaThanhToan">Đã thanh toán</option>
          <option value="KhongPhatSinh">Không phát sinh tiền</option>
        </select>
        <button class="btn btn-light border btn-sm" @click="fetchViolations(pagination.page)">
          <i class="fa-solid fa-rotate-right"></i>
        </button>
      </div>
    </div>

    <div v-if="paymentBanner" class="alert alert-info alert-dismissible fade show">
      <i class="fa-solid fa-circle-info me-2"></i>{{ paymentBanner }}
      <button type="button" class="btn-close" @click="paymentBanner = ''"></button>
    </div>

    <!-- Thống kê tóm tắt -->
    <div class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Tổng tiền chưa thanh toán</div>
          <div class="fs-4 fw-bold text-danger mt-1">
            {{ Number(summary.tongTienChuaThanhToan || 0).toLocaleString("vi-VN") }} VNĐ
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Điểm tiêu cực hiện tại</div>
          <div class="fs-4 fw-bold text-primary mt-1">{{ summary.diemTieuCuc }} / 3</div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Trạng thái thẻ độc giả</div>
          <div class="fs-5 fw-bold mt-1" :class="summary.trangThaiTaiKhoan === 'DanhSachDen' ? 'text-danger' : 'text-success'">
            {{ summary.trangThaiTaiKhoan === "DanhSachDen" ? "Danh sách đen" : "Đang hoạt động" }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <div class="lib-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center text-primary">
        <i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải danh sách vi phạm...
      </div>
      <div v-else-if="violations.length === 0" class="p-5 text-center text-muted">
        <i class="fa-regular fa-face-smile fa-3x mb-2 text-primary opacity-50"></i>
        <div>Bạn không có bản ghi vi phạm nào.</div>
      </div>
      <div v-else class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Mã vi phạm</th>
              <th>Loại vi phạm</th>
              <th>Phiếu / Sách</th>
              <th>Ngày vi phạm</th>
              <th>Số tiền</th>
              <th>Trạng thái</th>
              <th class="text-end">Thanh toán</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="v in violations" :key="v.MaViPham">
              <td class="fw-bold">{{ v.MaViPham }}</td>
              <td>
                <span class="fw-semibold">{{ violationTypeLabel(v.LoaiViPham) }}</span>
                <div v-if="v.SoNgayTre" class="text-muted">Trễ {{ v.SoNgayTre }} ngày</div>
                <div v-if="v.TiLeHuHao" class="text-muted">Hư hao {{ v.TiLeHuHao }}%</div>
              </td>
              <td>
                <div class="fw-semibold">{{ v.TenSach || "—" }}</div>
                <div class="text-muted">{{ v.MaPhieuMuon }}</div>
              </td>
              <td>{{ formatDateTime(v.NgayViPham) }}</td>
              <td class="fw-bold text-primary">
                {{ Number(v.SoTien || 0).toLocaleString("vi-VN") }} VNĐ
              </td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-danger-subtle text-danger-emphasis': v.TrangThaiThanhToan === 'ChuaThanhToan',
                    'bg-success-subtle text-success-emphasis': v.TrangThaiThanhToan === 'DaThanhToan',
                    'bg-secondary-subtle text-secondary-emphasis': v.TrangThaiThanhToan === 'KhongPhatSinh',
                  }"
                >
                  {{ paymentStatusLabel(v.TrangThaiThanhToan) }}
                </span>
                <div v-if="v.NgayThanhToan" class="text-muted" style="font-size: 0.72rem;">
                  {{ formatDateTime(v.NgayThanhToan) }}
                </div>
              </td>
              <td class="text-end">
                <button
                  v-if="v.TrangThaiThanhToan === 'ChuaThanhToan'"
                  class="btn lib-btn-primary btn-sm"
                  :disabled="payingId === v.MaViPham"
                  @click="startPayOS(v)"
                >
                  <i v-if="payingId === v.MaViPham" class="fa-solid fa-spinner fa-spin me-1"></i>
                  <i v-else class="fa-solid fa-qrcode me-1"></i>
                  Thanh toán
                </button>
                <span v-else class="text-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <PayOSModal
      :payment-data="activePayment"
      @close="activePayment = null"
      @refresh="refreshAfterPayment"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import violationService from "@/services/violation.service";
import PayOSModal from "@/components/PayOSModal.vue";

const route = useRoute();
const violations = ref([]);
const loading = ref(false);
const errorMsg = ref("");
const filterStatus = ref("");
const payingId = ref("");
const activePayment = ref(null);
const paymentBanner = ref("");

const summary = reactive({
  tongTienChuaThanhToan: 0,
  diemTieuCuc: 0,
  trangThaiTaiKhoan: "HoatDong",
});

const pagination = reactive({ page: 1, totalPages: 1 });

// Tải danh sách vi phạm theo trạng thái và số trang. Dùng trong ViolationsView.
async function fetchViolations(page = 1) {
  loading.value = true;
  errorMsg.value = "";
  try {
    const res = await violationService.getMyViolations({
      trangThai: filterStatus.value,
      page,
      limit: 15,
    });
    violations.value = res.items || [];
    pagination.page = res.page || 1;
    pagination.totalPages = res.totalPages || 1;
    if (res.summary) {
      summary.tongTienChuaThanhToan = res.summary.tongTienChuaThanhToan || 0;
      summary.diemTieuCuc = res.summary.diemTieuCuc || 0;
      summary.trangThaiTaiKhoan = res.summary.trangThaiTaiKhoan || "HoatDong";
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể tải danh sách vi phạm.";
  } finally {
    loading.value = false;
  }
}

// Yêu cầu liên kết PayOS và mở hộp thoại thanh toán. Dùng trong ViolationsView.
async function startPayOS(v) {
  payingId.value = v.MaViPham;
  errorMsg.value = "";
  try {
    activePayment.value = await violationService.createPayosLink(v.MaViPham);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể khởi tạo liên kết thanh toán PayOS.";
  } finally {
    payingId.value = "";
  }
}

// Tải lại vi phạm sau khi giao diện nhận sự kiện thanh toán. Dùng trong ViolationsView.
async function refreshAfterPayment() {
  activePayment.value = null;
  await fetchViolations(pagination.page);
}

// Đổi mã loại vi phạm thành nhãn hiển thị. Dùng trong ViolationsView.
function violationTypeLabel(t) {
  const map = {
    ChoQuaHan: "Quá hạn chờ nhận (>7 ngày)",
    NhanTre: "Nhận sách trễ hạn",
    TraTre: "Trả sách trễ hạn",
    MatSach: "Làm mất sách",
    HuHongHoanToan: "Hư hỏng hoàn toàn",
    HuHao: "Hư hao sách",
  };
  return map[t] || t;
}

// Đổi mã trạng thái thanh toán thành nhãn hiển thị. Dùng trong ViolationsView.
function paymentStatusLabel(s) {
  if (s === "ChuaThanhToan") return "Chưa thanh toán";
  if (s === "DaThanhToan") return "Đã thanh toán";
  if (s === "KhongPhatSinh") return "Không phát sinh";
  return s;
}

// Định dạng ngày giờ để hiển thị trên giao diện. Dùng trong ViolationsView.
function formatDateTime(d) {
  return d ? new Date(d).toLocaleString("vi-VN") : "—";
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => {
  if (route.query.payment === "success") {
    paymentBanner.value = `Giao dịch cho ${route.query.maViPham || "vi phạm"} đã được ghi nhận. Hệ thống cập nhật trạng thái ngay khi nhận webhook từ PayOS.`;
  } else if (route.query.payment === "cancelled") {
    paymentBanner.value = "Bạn đã hủy thao tác thanh toán. Khoản vi phạm vẫn giữ nguyên trạng thái Chưa thanh toán.";
  }
  fetchViolations(1);
});
</script>

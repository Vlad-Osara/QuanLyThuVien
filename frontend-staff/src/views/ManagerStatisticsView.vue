<!-- Màn hình ManagerStatistics được Vue Router hiển thị tại /manager/statistics. -->
<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
      <div>
        <div class="small text-primary fw-bold text-uppercase">Báo cáo tổng hợp</div>
        <h3 class="fw-bold mb-0">Thống Kê Hoạt Động Thư Viện</h3>
      </div>
      <button class="btn lib-btn-primary btn-sm px-3" :disabled="exporting" @click="exportExcel">
        <i v-if="exporting" class="fa-solid fa-spinner fa-spin me-1"></i>
        <i v-else class="fa-solid fa-file-excel me-1"></i>
        Xuất Excel (.xlsx)
      </button>
    </div>

    <!-- Bộ lọc thống kê -->
    <div class="lib-card p-3 mb-4">
      <div class="row g-2 align-items-end">
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Loại thống kê</label>
          <select v-model="filters.type" class="form-select form-select-sm" @change="fetchStats">
            <option value="borrows">Hoạt động mượn – trả sách</option>
            <option value="violations">Vi phạm &amp; Bồi thường</option>
            <option value="lossDamage">Sách mất &amp; Hư hao</option>
          </select>
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-semibold">Đơn vị thời gian</label>
          <select v-model="filters.unit" class="form-select form-select-sm" @change="fetchStats">
            <option value="hour">Giờ</option>
            <option value="day">Ngày</option>
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
            <option value="year">Năm</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Từ ngày</label>
          <input v-model="filters.fromDate" type="date" class="form-control form-control-sm" />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Đến ngày</label>
          <input v-model="filters.toDate" type="date" class="form-control form-control-sm" />
        </div>
        <div class="col-md-1 d-grid">
          <button class="btn lib-btn-primary btn-sm" @click="fetchStats">Lọc</button>
        </div>
      </div>
    </div>

    <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

    <!-- Summary cards -->
    <div v-if="summary" class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Lượt mượn trong kỳ</div>
          <div class="fs-4 fw-bold text-primary">{{ summary.borrows.total }}</div>
          <div class="small text-muted">Đang mượn: {{ summary.borrows.dangMuon }} • Đã trả: {{ summary.borrows.daTra }}</div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Vi phạm &amp; Bồi thường</div>
          <div class="fs-4 fw-bold text-danger">{{ summary.violations.total }} vi phạm</div>
          <div class="small text-muted">
            Đã thu: <strong>{{ Number(summary.violations.tongTienDaThu || 0).toLocaleString("vi-VN") }} đ</strong> •
            Chưa thu: <strong>{{ Number(summary.violations.tongTienChuaThu || 0).toLocaleString("vi-VN") }} đ</strong>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="lib-card p-3">
          <div class="small text-muted fw-semibold">Sự cố mất &amp; hư hao sách</div>
          <div class="fs-4 fw-bold text-warning-emphasis">{{ summary.lossDamage.tongSuCo }} trường hợp</div>
          <div class="small text-muted">
            Mất: {{ summary.lossDamage.matSach }} • Hỏng HT: {{ summary.lossDamage.huHongHoanToan }} • Hư hao: {{ summary.lossDamage.huHao }}
          </div>
        </div>
      </div>
    </div>

    <!-- Biểu đồ Chart.js -->
    <div class="lib-card p-4 mb-4">
      <h6 class="fw-bold text-primary-emphasis mb-3">Biểu đồ trực quan theo {{ unitLabel(filters.unit) }}</h6>
      <div v-if="timeSeries.length === 0" class="text-center py-5 text-muted">
        Không có dữ liệu thống kê trong khoảng thời gian đã chọn.
      </div>
      <div v-else style="height: 320px;">
        <canvas ref="chartCanvas"></canvas>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import { Chart, registerables } from "chart.js";
import statisticsService from "@/services/statistics.service";

Chart.register(...registerables);

const chartCanvas = ref(null);
let chartInstance = null;

const summary = ref(null);
const timeSeries = ref([]);
const errorMsg = ref("");
const exporting = ref(false);

const now = new Date();
const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

const filters = reactive({
  type: "borrows",
  unit: "day",
  fromDate: firstDay,
  toDate: lastDay,
});

// Đổi đơn vị nhóm thống kê thành nhãn hiển thị. Dùng trong ManagerStatisticsView.
function unitLabel(u) {
  const map = { hour: "giờ", day: "ngày", week: "tuần", month: "tháng", year: "năm" };
  return map[u] || u;
}

// Dựng lại biểu đồ từ số liệu thống kê đang có. Dùng trong ManagerStatisticsView.
function renderChart() {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  if (!chartCanvas.value || timeSeries.value.length === 0) return;

  const labels = timeSeries.value.map((r) => r._id);
  let datasets = [];

  if (filters.type === "violations") {
    datasets = [
      {
        label: "Số vi phạm",
        data: timeSeries.value.map((r) => r.soViPham),
        backgroundColor: "rgba(37, 99, 235, 0.75)",
        borderColor: "#1d4ed8",
        borderWidth: 1,
      },
    ];
  } else if (filters.type === "lossDamage") {
    datasets = [
      {
        label: "Mất sách",
        data: timeSeries.value.map((r) => r.matSach),
        backgroundColor: "rgba(220, 38, 38, 0.75)",
      },
      {
        label: "Hư hỏng hoàn toàn",
        data: timeSeries.value.map((r) => r.huHongHoanToan),
        backgroundColor: "rgba(29, 78, 216, 0.75)",
      },
      {
        label: "Hư hao nhẹ",
        data: timeSeries.value.map((r) => r.huHao),
        backgroundColor: "rgba(56, 189, 248, 0.85)",
      },
    ];
  } else {
    datasets = [
      {
        label: "Tổng đăng ký mượn",
        data: timeSeries.value.map((r) => r.dangKyMoi),
        backgroundColor: "rgba(37, 99, 235, 0.75)",
      },
      {
        label: "Đã trả",
        data: timeSeries.value.map((r) => r.daTra),
        backgroundColor: "rgba(14, 165, 233, 0.75)",
      },
    ];
  }

  chartInstance = new Chart(chartCanvas.value, {
    type: "bar",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });
}

// Tải thống kê theo bộ lọc và cập nhật biểu đồ. Dùng trong ManagerStatisticsView.
async function fetchStats() {
  errorMsg.value = "";
  try {
    const res = await statisticsService.getOverview(filters);
    summary.value = res.summary;
    timeSeries.value = res.timeSeries || [];
    await nextTick();
    renderChart();
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể tải dữ liệu thống kê.";
  }
}

// Xuất số liệu theo bộ lọc hiện hành thành tệp Excel. Dùng trong ManagerStatisticsView.
async function exportExcel() {
  exporting.value = true;
  errorMsg.value = "";
  try {
    const blob = await statisticsService.exportExcel(filters);
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement("a");
    link.href = url;
    link.download = `BaoCaoThongKe_${filters.type}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Xuất tệp Excel thất bại.";
  } finally {
    exporting.value = false;
  }
}

// Khởi tạo màn hình khi Vue mount component. Tải thống kê theo bộ lọc và cập nhật biểu đồ.
onMounted(fetchStats);
onBeforeUnmount(() => {
  if (chartInstance) chartInstance.destroy();
});
</script>

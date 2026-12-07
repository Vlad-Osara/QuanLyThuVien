<!-- Màn hình AdminAuditLogs được Vue Router hiển thị tại /admin/audit-logs. -->
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <div class="small text-primary fw-bold text-uppercase">
          Kiểm toán hệ thống • Chỉ Admin
        </div>
        <h3 class="fw-bold mb-1">Nhật Ký Hoạt Động</h3>
        <p class="small text-muted mb-0">
          Tra cứu lịch sử thao tác trên sách, phiếu mượn, vi phạm và tài khoản
          (dữ liệu chỉ đọc).
        </p>
      </div>
      <button
        class="btn btn-light border btn-sm"
        @click="fetchLogs(pagination.page)"
      >
        <i class="fa-solid fa-rotate-right me-1"></i> Làm mới
      </button>
    </div>

    <!-- Bộ lọc -->
    <div class="lib-card p-3 mb-3">
      <form class="row g-2" @submit.prevent="fetchLogs(1)">
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Mã sách</label>
          <input
            v-model="filters.maSach"
            type="text"
            class="form-control form-control-sm"
            placeholder="SACH-000001"
          />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Mã độc giả</label>
          <input
            v-model="filters.maDocGia"
            type="text"
            class="form-control form-control-sm"
            placeholder="DG-000001"
          />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Mã nhân viên</label>
          <input
            v-model="filters.maNV"
            type="text"
            class="form-control form-control-sm"
            placeholder="NV-0001"
          />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Loại sự kiện</label>
          <select
            v-model="filters.loaiNhatKy"
            class="form-select form-select-sm"
          >
            <option value="">Tất cả sự kiện</option>
            <option value="MuonTraSach">Mượn trả sách</option>
            <option value="QuanLySach">Quản lý sách</option>
            <option value="NXB">Nhà xuất bản</option>
            <option value="QuanLyTheLoai">Thể loại</option>
            <option value="ViPham">Vi phạm</option>
            <option value="ThanhToan">Thanh toán</option>
            <option value="QuanLyTaiKhoan">Quản lý tài khoản</option>
            <option value="UngTuyen">Ứng tuyển</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Hành động</label>
          <input
            v-model="filters.hanhDong"
            type="text"
            class="form-control form-control-sm"
            placeholder="Tên hành động..."
          />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Từ ngày</label>
          <input
            v-model="filters.fromDate"
            type="date"
            class="form-control form-control-sm"
          />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold">Đến ngày</label>
          <input
            v-model="filters.toDate"
            type="date"
            class="form-control form-control-sm"
          />
        </div>
        <div class="col-md-3 d-flex align-items-end gap-2">
          <button type="submit" class="btn lib-btn-primary btn-sm flex-grow-1">
            Lọc nhật ký
          </button>
          <button
            type="button"
            class="btn btn-light border btn-sm"
            @click="resetFilters"
          >
            Xóa lọc
          </button>
        </div>
      </form>
    </div>

    <div class="d-flex justify-content-between small text-muted mb-2 px-1">
      <span
        >Tổng sự kiện: <strong>{{ pagination.total }}</strong> • Đang hiển thị:
        <strong>{{ logs.length }}</strong></span
      >
      <span><i class="fa-solid fa-lock me-1"></i> Nhật ký chỉ đọc</span>
    </div>

    <div v-if="errorMsg" class="alert alert-danger py-2 small">
      {{ errorMsg }}
    </div>

    <div class="lib-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover lib-table mb-0 small">
          <thead>
            <tr>
              <th>Thời điểm</th>
              <th>Sự kiện</th>
              <th>Sách / Phiếu</th>
              <th>Độc giả</th>
              <th>Nhân viên phụ trách</th>
              <th>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.MaNhatKy">
              <td class="text-nowrap">
                {{ new Date(log.ThoiGian).toLocaleString("vi-VN") }}
              </td>
              <td>
                <span
                  class="badge bg-primary-subtle text-primary-emphasis mb-1"
                  >{{ log.HanhDong }}</span
                >
                <div class="text-muted" style="font-size: 0.72rem">
                  {{ log.LoaiNhatKy }}
                </div>
              </td>
              <td>
                <div v-if="log.MaSach" class="fw-semibold">
                  {{ log.TenSach || log.MaSach }}
                </div>
                <div v-if="log.MaPhieuMuon" class="text-muted">
                  {{ log.MaPhieuMuon }}
                </div>
                <span v-if="!log.MaSach && !log.MaPhieuMuon">—</span>
              </td>
              <td>
                <div v-if="log.MaDocGia" class="fw-semibold">
                  {{ log.TenDocGia || log.MaDocGia }}
                </div>
                <div v-if="log.MaDocGia" class="text-muted">
                  {{ log.MaDocGia }}
                </div>
                <span v-else>—</span>
              </td>
              <td>
                <div v-if="log.MaNV" class="fw-semibold">
                  {{ log.TenNhanVien || log.MaNV }}
                </div>
                <div v-if="log.MaNV" class="text-muted">{{ log.MaNV }}</div>
                <span v-else>Hệ thống</span>
              </td>
              <td>
                <div>{{ log.ChiTiet }}</div>
                <div v-if="log.LyDo" class="text-primary mt-1">
                  <strong>Lý do:</strong> {{ log.LyDo }}
                </div>
              </td>
            </tr>
            <tr v-if="logs.length === 0">
              <td colspan="6" class="text-center py-4 text-muted">
                Không có nhật ký phù hợp bộ lọc.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <nav
      v-if="pagination.totalPages > 1"
      class="mt-3 d-flex justify-content-center"
    >
      <ul class="pagination pagination-sm mb-0">
        <li
          v-for="p in pagination.totalPages"
          :key="p"
          class="page-item"
          :class="{ active: p === pagination.page }"
        >
          <button class="page-link" @click="fetchLogs(p)">{{ p }}</button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import auditLogService from "@/services/audit-log.service";

const logs = ref([]);
const errorMsg = ref("");
const filters = reactive({
  maSach: "",
  maDocGia: "",
  maNV: "",
  loaiNhatKy: "",
  hanhDong: "",
  fromDate: "",
  toDate: "",
});
const pagination = reactive({ page: 1, total: 0, totalPages: 1 });

// Tải nhật ký kiểm toán theo bộ lọc và số trang. Dùng trong AdminAuditLogsView.
async function fetchLogs(page = 1) {
  errorMsg.value = "";
  try {
    const res = await auditLogService.list({ ...filters, page, limit: 20 });
    logs.value = res.items || [];
    pagination.page = res.page || 1;
    pagination.total = res.total || 0;
    pagination.totalPages = res.totalPages || 1;
  } catch (err) {
    errorMsg.value =
      err.response?.data?.message || "Không thể tải nhật ký hệ thống.";
  }
}

// Xóa điều kiện lọc và tải lại dữ liệu. Dùng trong AdminAuditLogsView.
function resetFilters() {
  filters.maSach = "";
  filters.maDocGia = "";
  filters.maNV = "";
  filters.loaiNhatKy = "";
  filters.hanhDong = "";
  filters.fromDate = "";
  filters.toDate = "";
  fetchLogs(1);
}

// Khởi tạo dữ liệu hoặc tích hợp giao diện sau khi Vue mount component.
onMounted(() => fetchLogs(1));
</script>

<!-- Biểu mẫu thêm hoặc sửa sách được ManagerBooksView mở. -->
<template>
  <div v-if="visible" class="modal fade show d-block" tabindex="-1" style="background: rgba(15, 23, 42, 0.55);">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header text-white" style="background: linear-gradient(90deg, #0b2247, #1d4ed8);">
          <h5 class="modal-title fw-bold">
            {{ isEdit ? "Chỉnh Sửa Thông Tin Sách" : "Thêm Sách Mới Vào Kho" }}
          </h5>
          <button type="button" class="btn-close btn-close-white" @click="$emit('close')"></button>
        </div>

        <form @submit.prevent="submitForm" novalidate>
          <div class="modal-body p-4" style="max-height: 75vh; overflow-y: auto;">
            <div class="row g-3">
              <div class="col-12">
                <label class="form-label small fw-semibold">Tên cuốn sách *</label>
                <input
                  v-model="form.TenSach"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.TenSach }"
                />
                <div v-if="fieldErrors.TenSach" class="invalid-feedback">{{ fieldErrors.TenSach }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Thể loại *</label>
                <select
                  v-model="form.MaTheLoai"
                  class="form-select"
                  :class="{ 'is-invalid': fieldErrors.MaTheLoai }"
                >
                  <option value="" disabled>-- Chọn thể loại --</option>
                  <option v-for="c in categories" :key="c.MaTheLoai" :value="c.MaTheLoai">
                    {{ c.TenTheLoai }}
                  </option>
                </select>
                <div v-if="fieldErrors.MaTheLoai" class="invalid-feedback">{{ fieldErrors.MaTheLoai }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Nhà xuất bản *</label>
                <select
                  v-model="form.MaNXB"
                  class="form-select"
                  :class="{ 'is-invalid': fieldErrors.MaNXB }"
                >
                  <option value="" disabled>-- Chọn nhà xuất bản --</option>
                  <option v-for="p in publishers" :key="p.MaNXB" :value="p.MaNXB">
                    {{ p.TenNXB }} ({{ p.MaNXB }})
                  </option>
                </select>
                <div v-if="fieldErrors.MaNXB" class="invalid-feedback">{{ fieldErrors.MaNXB }}</div>
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold">Tác giả *</label>
                <input
                  v-model="form.TacGia"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.TacGia }"
                />
                <div v-if="fieldErrors.TacGia" class="invalid-feedback">{{ fieldErrors.TacGia }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Số quyển tồn kho *</label>
                <input
                  v-model="form.SoQuyen"
                  type="number"
                  min="0"
                  step="1"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.SoQuyen }"
                />
                <div v-if="fieldErrors.SoQuyen" class="invalid-feedback">{{ fieldErrors.SoQuyen }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Đơn giá (VNĐ) *</label>
                <input
                  v-model="form.DonGia"
                  type="number"
                  min="0"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.DonGia }"
                />
                <div v-if="fieldErrors.DonGia" class="invalid-feedback">{{ fieldErrors.DonGia }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Năm xuất bản *</label>
                <input
                  v-model="form.NamXuatBan"
                  type="number"
                  min="1800"
                  :max="maxPublishYear"
                  step="1"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.NamXuatBan }"
                />
                <div v-if="fieldErrors.NamXuatBan" class="invalid-feedback">{{ fieldErrors.NamXuatBan }}</div>
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold">Ảnh bìa sách (JPG, PNG, WebP - tối đa 5MB) *</label>
                <input
                  ref="fileInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.HinhAnh }"
                  @change="onFile"
                />
                <div v-if="fieldErrors.HinhAnh" class="invalid-feedback">{{ fieldErrors.HinhAnh }}</div>
                <div v-if="previewUrl" class="mt-2 d-flex align-items-center gap-3 p-2 bg-light rounded-3 border">
                  <img
                    :src="previewUrl"
                    alt="Xem trước ảnh bìa"
                    class="rounded-2 border bg-white"
                    style="width: 84px; height: 116px; object-fit: cover;"
                  />
                  <div class="small text-muted">
                    <div class="fw-semibold text-dark">Ảnh bìa xem trước</div>
                    <div v-if="file">{{ file.name }} ({{ Math.round(file.size / 1024) }} KB)</div>
                    <div v-else>Đang sử dụng ảnh hiện tại. Chọn file mới nếu muốn thay đổi.</div>
                  </div>
                </div>
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold">Tóm tắt nội dung *</label>
                <textarea
                  v-model="form.MoTa"
                  rows="3"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.MoTa }"
                ></textarea>
                <div v-if="fieldErrors.MoTa" class="invalid-feedback">{{ fieldErrors.MoTa }}</div>
              </div>
            </div>

            <div v-if="errorMsg" class="alert alert-danger py-2 small mt-3">{{ errorMsg }}</div>
          </div>

          <div class="modal-footer bg-light">
            <button type="button" class="btn btn-light border" @click="$emit('close')">Hủy</button>
            <button type="submit" class="btn lib-btn-primary px-4" :disabled="saving">
              <i v-if="saving" class="fa-solid fa-spinner fa-spin me-1"></i>
              {{ isEdit ? "Cập Nhật" : "Lưu Sách Mới" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onUnmounted, reactive, ref, watch } from "vue";
import bookService from "@/services/book.service";

const props = defineProps({
  visible: { type: Boolean, default: false },
  book: { type: Object, default: null },
  publishers: { type: Array, default: () => [] },
  categories: { type: Array, default: () => [] },
});

const emit = defineEmits(["close", "saved"]);

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const maxPublishYear = new Date().getFullYear() + 1;

const saving = ref(false);
const errorMsg = ref("");
const file = ref(null);
const localPreviewUrl = ref("");
const fileInputRef = ref(null);

const form = reactive({
  TenSach: "",
  MaTheLoai: "",
  MaNXB: "",
  TacGia: "",
  SoQuyen: "",
  DonGia: "",
  NamXuatBan: "",
  MoTa: "",
});

const fieldErrors = reactive({
  TenSach: "",
  MaTheLoai: "",
  MaNXB: "",
  TacGia: "",
  SoQuyen: "",
  DonGia: "",
  NamXuatBan: "",
  HinhAnh: "",
  MoTa: "",
});

// Xác định chế độ sửa từ mã bản ghi được truyền vào hộp thoại. Dùng trong BookFormModal.
const isEdit = computed(() => Boolean(props.book?.MaSach));
// Ưu tiên ảnh vừa chọn để xem trước, dùng ảnh hiện tại khi sửa nếu chưa chọn tệp. Dùng trong BookFormModal.
const previewUrl = computed(() => localPreviewUrl.value || (isEdit.value ? props.book?.HinhAnh || "" : ""));

// Thu hồi URL ảnh xem trước đã tạo để giải phóng tài nguyên. Dùng trong BookFormModal.
function revokePreview() {
  if (localPreviewUrl.value) {
    URL.revokeObjectURL(localPreviewUrl.value);
    localPreviewUrl.value = "";
  }
}

// Xóa trạng thái lỗi của biểu mẫu trước lượt chỉnh sửa hoặc kiểm tra mới. Dùng trong BookFormModal.
function clearErrors() {
  errorMsg.value = "";
  Object.keys(fieldErrors).forEach((k) => {
    fieldErrors[k] = "";
  });
}

// Đồng bộ dữ liệu hiển thị khi thông tin truyền vào hoặc trạng thái mở của hộp thoại thay đổi.
watch(
  () => [props.visible, props.book],
  ([vis]) => {
    if (!vis) {
      revokePreview();
      return;
    }
    clearErrors();
    revokePreview();
    file.value = null;
    if (fileInputRef.value) fileInputRef.value.value = "";
    if (props.book) {
      form.TenSach = props.book.TenSach || "";
      form.MaTheLoai = props.book.MaTheLoai || "";
      form.MaNXB = props.book.MaNXB || "";
      form.TacGia = props.book.TacGia || "";
      form.SoQuyen = props.book.SoQuyen ?? "";
      form.DonGia = props.book.DonGia ?? "";
      form.NamXuatBan = props.book.NamXuatBan ?? "";
      form.MoTa = props.book.MoTa || "";
    } else {
      form.TenSach = "";
      form.MaTheLoai = "";
      form.MaNXB = "";
      form.TacGia = "";
      form.SoQuyen = "";
      form.DonGia = "";
      form.NamXuatBan = "";
      form.MoTa = "";
    }
  }
);

// Giải phóng tài nguyên giao diện sau khi component bị gỡ.
onUnmounted(() => {
  revokePreview();
});

// Lấy tệp đã chọn từ sự kiện input để dùng khi lưu. Dùng trong BookFormModal.
function onFile(e) {
  fieldErrors.HinhAnh = "";
  const selected = e.target.files?.[0] || null;
  revokePreview();
  if (!selected) {
    file.value = null;
    return;
  }
  if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
    fieldErrors.HinhAnh = "Ảnh bìa chỉ hỗ trợ định dạng JPG, PNG hoặc WebP.";
    file.value = null;
    e.target.value = "";
    return;
  }
  if (selected.size > MAX_IMAGE_SIZE) {
    fieldErrors.HinhAnh = "Kích thước ảnh bìa tối đa 5MB.";
    file.value = null;
    e.target.value = "";
    return;
  }
  file.value = selected;
  localPreviewUrl.value = URL.createObjectURL(selected);
}

// Kiểm tra các trường và hiển thị lỗi trước khi gửi biểu mẫu. Dùng trong BookFormModal.
function validateForm() {
  clearErrors();

  if (!form.TenSach.trim()) fieldErrors.TenSach = "Vui lòng nhập tên cuốn sách.";
  if (!form.MaTheLoai) fieldErrors.MaTheLoai = "Vui lòng chọn thể loại.";
  if (!form.MaNXB) fieldErrors.MaNXB = "Vui lòng chọn nhà xuất bản.";
  if (!form.TacGia.trim()) fieldErrors.TacGia = "Vui lòng nhập tên tác giả.";

  const rawSoQuyen = String(form.SoQuyen ?? "").trim();
  const soQuyen = Number(rawSoQuyen);
  if (!rawSoQuyen) {
    fieldErrors.SoQuyen = "Vui lòng nhập số quyển tồn kho.";
  } else if (!Number.isInteger(soQuyen) || soQuyen < 0) {
    fieldErrors.SoQuyen = "Số quyển phải là số nguyên không âm.";
  }

  const rawDonGia = String(form.DonGia ?? "").trim();
  const donGia = Number(rawDonGia);
  if (!rawDonGia) {
    fieldErrors.DonGia = "Vui lòng nhập đơn giá sách.";
  } else if (Number.isNaN(donGia) || donGia < 0) {
    fieldErrors.DonGia = "Đơn giá phải là số không âm.";
  }

  const rawNam = String(form.NamXuatBan ?? "").trim();
  const nam = Number(rawNam);
  if (!rawNam) {
    fieldErrors.NamXuatBan = "Vui lòng nhập năm xuất bản.";
  } else if (!Number.isInteger(nam) || nam < 1800 || nam > maxPublishYear) {
    fieldErrors.NamXuatBan = `Năm xuất bản phải là số nguyên từ 1800 đến ${maxPublishYear}.`;
  }

  if (!file.value && (!isEdit.value || !props.book?.HinhAnh)) {
    fieldErrors.HinhAnh = "Vui lòng chọn ảnh bìa sách.";
  }

  if (!form.MoTa.trim()) fieldErrors.MoTa = "Vui lòng nhập tóm tắt nội dung sách.";

  return !Object.values(fieldErrors).some(Boolean);
}

// Gửi dữ liệu để tạo mới hoặc cập nhật theo chế độ của hộp thoại. Dùng trong BookFormModal.
async function submitForm() {
  if (!validateForm()) {
    errorMsg.value = "Vui lòng kiểm tra lại các trường bị bỏ trống hoặc sai định dạng.";
    return;
  }
  saving.value = true;
  errorMsg.value = "";
  try {
    const fd = new FormData();
    fd.append("TenSach", form.TenSach.trim());
    fd.append("MaTheLoai", form.MaTheLoai);
    fd.append("MaNXB", form.MaNXB);
    fd.append("TacGia", form.TacGia.trim());
    fd.append("SoQuyen", String(form.SoQuyen).trim());
    fd.append("DonGia", String(form.DonGia).trim());
    fd.append("NamXuatBan", String(form.NamXuatBan).trim());
    fd.append("MoTa", form.MoTa.trim());
    if (file.value) fd.append("HinhAnh", file.value);

    if (isEdit.value) {
      await bookService.update(props.book.MaSach, fd);
    } else {
      await bookService.create(fd);
    }
    emit("saved");
  } catch (err) {
    errorMsg.value = err.response?.data?.message || "Không thể lưu thông tin sách.";
  } finally {
    saving.value = false;
  }
}
</script>

<!-- Hộp thoại xác nhận thao tác thay thế window.confirm mặc định của trình duyệt. -->
<template>
  <div
    v-if="visible"
    class="modal fade show d-block"
    tabindex="-1"
    style="background: rgba(15, 23, 42, 0.55); z-index: 1060;"
    @click.self="!loading && $emit('cancel')"
  >
    <div class="modal-dialog modal-dialog-centered modal-sm" style="max-width: 440px;">
      <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
        <div class="modal-header border-0 pb-0 pt-4 px-4 align-items-start gap-3">
          <div
            class="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
            :class="iconWrapperClass"
            style="width: 44px; height: 44px;"
          >
            <i :class="iconClass" class="fs-5"></i>
          </div>
          <div class="flex-grow-1">
            <h5 class="modal-title fw-bold text-dark mb-1" style="font-size: 1.05rem;">
              {{ title }}
            </h5>
            <p class="text-secondary small mb-0" style="line-height: 1.5;">
              {{ message }}
            </p>
          </div>
          <button
            type="button"
            class="btn-close"
            :disabled="loading"
            @click="$emit('cancel')"
          ></button>
        </div>

        <div class="modal-footer border-0 pt-3 pb-4 px-4 gap-2">
          <button
            type="button"
            class="btn btn-light border px-3"
            :disabled="loading"
            @click="$emit('cancel')"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="btn px-4 fw-semibold"
            :class="confirmBtnClass"
            :disabled="loading"
            @click="$emit('confirm')"
          >
            <i v-if="loading" class="fa-solid fa-spinner fa-spin me-1"></i>
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: "Xác nhận thao tác" },
  message: { type: String, default: "" },
  confirmText: { type: String, default: "Xác nhận" },
  cancelText: { type: String, default: "Hủy" },
  variant: { type: String, default: "danger" },
  loading: { type: Boolean, default: false },
});

defineEmits(["confirm", "cancel"]);

const iconWrapperClass = computed(() => {
  if (props.variant === "warning") return "bg-warning-subtle text-warning-emphasis";
  if (props.variant === "primary") return "bg-primary-subtle text-primary";
  return "bg-danger-subtle text-danger";
});

const iconClass = computed(() => {
  if (props.variant === "warning") return "fa-solid fa-triangle-exclamation";
  if (props.variant === "primary") return "fa-solid fa-circle-question";
  return "fa-solid fa-trash-can";
});

const confirmBtnClass = computed(() => {
  if (props.variant === "warning") return "btn-warning text-dark";
  if (props.variant === "primary") return "lib-btn-primary";
  return "btn-danger";
});
</script>

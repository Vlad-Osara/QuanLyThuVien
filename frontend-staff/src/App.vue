<!-- Khung gốc do main.js gắn vào trang để hiển thị màn hình theo router. -->
<template>
  <div class="d-flex flex-column min-vh-100">
    <StaffHeader />
    <main class="flex-grow-1 py-4">
      <div class="container">
        <router-view />
      </div>
    </main>
    <StaffFooter />
  </div>
</template>

<script setup>
import StaffHeader from "@/components/StaffHeader.vue";
import StaffFooter from "@/components/StaffFooter.vue";
</script>

<!-- Khung gốc do main.js gắn vào trang để hiển thị màn hình theo router. -->
<template>
  <div class="d-flex flex-column min-vh-100">
    <ReaderHeader />
    <main class="flex-grow-1 py-4">
      <div class="container">
        <router-view />
      </div>
    </main>
    <ReaderFooter />
  </div>
</template>

<script setup>
import ReaderHeader from "@/components/ReaderHeader.vue";
import ReaderFooter from "@/components/ReaderFooter.vue";
</script>

import { createApp } from "vue";
import { createPinia } from "pinia";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./assets/theme.css";

import App from "./App.vue";
import router from "./router";

const app = createApp(App);
// Cài Pinia trước khi router hoặc component đọc store.
app.use(createPinia());
// Cài Vue Router để ứng dụng có thể hiển thị màn hình theo URL.
app.use(router);
// Gắn ứng dụng Vue vào phần tử app của index.html.
app.mount("#app");

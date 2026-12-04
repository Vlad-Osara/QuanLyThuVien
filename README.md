# Hệ thống Quản lý Thư viện (MEVN Stack)

Ứng dụng web quản lý mượn – trả sách thư viện được xây dựng theo kiến trúc **MEVN Stack**:

- **Backend (`backend/` - cổng `3000`)**: Node.js + Express 5 + MongoDB Native Driver, tổ chức phân lớp `routes -> controllers -> services -> utils`.
- **Cổng Độc giả (`frontend-reader/` - cổng `3001`)**: Vue 3 + Vite + Vue Router 4 + Axios + Bootstrap 5.3.8 + FontAwesome 7.3.1 (tone màu xanh dương).
- **Cổng Nhân viên & Quản trị (`frontend-staff/` - cổng `3002`)**: Vue 3 + Vite + Vue Router 4 + Axios + Bootstrap 5.3.8 + FontAwesome 7.3.1 + Chart.js (tone màu xanh dương nhất quán).

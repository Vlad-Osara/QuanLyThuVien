# Hệ thống Quản lý Thư viện (MEVN Stack)

## Cấu hình JSON

Các tệp `package.json` và `vercel.json` dùng JSON chuẩn. Phần dưới giải thích các trường cấu hình để những tệp này vẫn được npm và Vercel đọc trực tiếp.

| Tệp hoặc trường | Tác dụng và nơi sử dụng |
| --- | --- |
| `package.json` · `name`, `version` | Định danh và phiên bản của từng gói backend, cổng độc giả và cổng nhân viên trong npm. |
| `package.json` · `description`, `license`, `author` | Thông tin mô tả, giấy phép và tác giả trong siêu dữ liệu gói backend. |
| `package.json` · `private` | Ngăn npm vô tình xuất bản hai gói frontend. |
| `package.json` · `type`, `main` | Node đọc backend dưới dạng CommonJS và dùng `server.js` làm điểm vào của gói. Hai frontend khai báo ES modules. |
| Backend · `scripts.start`, `scripts.dev`, `scripts.test` | Chạy API bằng Node, chạy API với Nodemon tự khởi động lại khi sửa mã, hoặc chạy các bài kiểm thử bằng Node. |
| Frontend · `scripts.dev`, `scripts.build`, `scripts.preview` | Khởi động Vite, đóng gói vào `dist`, hoặc xem bản đã đóng gói cục bộ. |
| Backend · `dependencies` | Express xử lý HTTP, CORS và Helmet đặt chính sách header, Multer nhận ảnh, MongoDB truy cập dữ liệu và dotenv nạp biến môi trường. bcryptjs, jsonwebtoken, google-auth-library và express-rate-limit phục vụ xác thực. Cloudinary lưu ảnh, Nodemailer gửi OTP, ExcelJS xuất báo cáo và node-cron chạy tác vụ định kỳ. |
| Frontend · `dependencies` | Vue dựng giao diện, Vue Router điều hướng, Pinia lưu trạng thái, Axios gọi API, Bootstrap và Font Awesome cung cấp kiểu hiển thị và biểu tượng. Cổng độc giả dùng `qrcode` trong hộp thoại PayOS. Cổng nhân viên dùng Chart.js trên màn hình thống kê. |
| `devDependencies` | Nodemon hỗ trợ phát triển backend. Vite và plugin Vue hỗ trợ máy chủ phát triển và biên dịch frontend. |
| `package-lock.json` | npm sinh tệp này để cố định phiên bản đã giải quyết của cả phụ thuộc trực tiếp lẫn gián tiếp. `npm ci` dùng tệp khóa để cài đặt nhất quán. |
| Hai tệp `vercel.json` · `rewrites` | Vercel khớp đường dẫn bằng `source` và phục vụ `destination` là `/index.html`. Nhờ đó Vue Router xử lý được cả URL mở trực tiếp hoặc tải lại. Cấu hình proxy `/api` trong Vite chỉ áp dụng khi phát triển. |

Ứng dụng web quản lý mượn – trả sách thư viện được xây dựng theo kiến trúc **MEVN Stack**:

- **Backend (`backend/` - cổng `3000`)**: Node.js + Express 5 + MongoDB Native Driver, tổ chức phân lớp `routes -> controllers -> services -> utils`.
- **Cổng Độc giả (`frontend-reader/` - cổng `3001`)**: Vue 3 + Vite + Vue Router 4 + Axios + Bootstrap 5.3.8 + FontAwesome 7.3.1 (tone màu xanh dương).
- **Cổng Nhân viên & Quản trị (`frontend-staff/` - cổng `3002`)**: Vue 3 + Vite + Vue Router 4 + Axios + Bootstrap 5.3.8 + FontAwesome 7.3.1 + Chart.js (tone màu xanh dương nhất quán).

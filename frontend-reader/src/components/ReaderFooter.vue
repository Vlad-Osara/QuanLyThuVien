<!-- Chân trang dùng chung trong bố cục cổng độc giả. -->
<template>
  <footer class="lib-footer py-4 mt-5">
    <div class="container">
      <div class="row g-4">
        <div class="col-md-4">
          <h6 class="text-white fw-bold d-flex align-items-center gap-2 mb-2">
            <i class="fa-solid fa-book-open text-info"></i>
            Library Book Management System
          </h6>
          <p class="small mb-0 text-light opacity-75">
            Hệ thống quản lý mượn trả sách trực tuyến - Trường Công nghệ Thông tin và Truyền thông, Đại học Cần Thơ.
          </p>
        </div>

        <div class="col-md-4">
          <h6 class="text-info fw-bold text-uppercase small mb-2">Nội quy mượn sách</h6>
          <ul class="list-unstyled small mb-0 text-light opacity-75">
            <li>• Mỗi thẻ được mượn tối đa <strong>03 quyển sách</strong> đang lưu thông</li>
            <li>• Thời hạn nhận sách sau duyệt: <strong>03 ngày</strong></li>
            <li>• Thời hạn mượn tiêu chuẩn: <strong>14 ngày</strong> (gia hạn 1 lần +7 ngày)</li>
            <li>• Điểm tiêu cực &gt; 3 sẽ tự động đưa vào Danh sách đen</li>
          </ul>
        </div>

        <div class="col-md-4">
          <h6 class="text-info fw-bold text-uppercase small mb-2">Thông tin liên hệ</h6>
          <ul class="list-unstyled small mb-0 text-light opacity-75">
            <li><i class="fa-solid fa-location-dot me-2 text-info"></i>Khu II, Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ</li>
            <li><i class="fa-solid fa-envelope me-2 text-info"></i>thuvien@ctu.edu.vn</li>
            <li><i class="fa-solid fa-phone me-2 text-info"></i>(0292) 3831 565</li>
          </ul>
        </div>
      </div>
    </div>
  </footer>
</template>

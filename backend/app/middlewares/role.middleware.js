const ApiError = require("../api-error");

// Tạo middleware kiểm tra vai trò của người dùng đã xác thực. Được gọi từ audit-log.route.js, book.route.js, borrow.route.js, category.route.js, publisher.route.js, staff-application.route.js, statistics.route.js, user-admin.route.js, violation.route.js.
function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Vui lòng đăng nhập để tiếp tục."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "Bạn không có quyền thực hiện thao tác này."));
    }
    return next();
  };
}

module.exports = { requireRoles };

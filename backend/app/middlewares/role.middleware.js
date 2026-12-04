const ApiError = require("../api-error");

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

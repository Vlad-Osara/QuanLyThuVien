class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    if (details) {
      this.details = details;
    }
  }
}

module.exports = ApiError;

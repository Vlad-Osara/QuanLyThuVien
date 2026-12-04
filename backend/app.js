const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const config = require("./app/config");
const ApiError = require("./app/api-error");

const authRouter = require("./app/routes/auth.route");
const profileRouter = require("./app/routes/profile.route");
const bookRouter = require("./app/routes/book.route");
const publisherRouter = require("./app/routes/publisher.route");
const categoryRouter = require("./app/routes/category.route");
const borrowRouter = require("./app/routes/borrow.route");
const violationRouter = require("./app/routes/violation.route");
const notificationRouter = require("./app/routes/notification.route");
const auditLogRouter = require("./app/routes/audit-log.route");
const staffAppRouter = require("./app/routes/staff-application.route");
const userAdminRouter = require("./app/routes/user-admin.route");
const statisticsRouter = require("./app/routes/statistics.route");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: [config.app.readerUrl, config.app.staffUrl, "http://localhost:3001", "http://localhost:3002"],
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Library Book Management System API.",
    version: "1.0.0",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);
app.use("/api/books", bookRouter);
app.use("/api/publishers", publisherRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/borrows", borrowRouter);
app.use("/api/violations", violationRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/audit-logs", auditLogRouter);
app.use("/api/staff-applications", staffAppRouter);
app.use("/api/admin/users", userAdminRouter);
app.use("/api/statistics", statisticsRouter);

app.use((req, res, next) => {
  return next(new ApiError(404, "Resource not found"));
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const payload = {
    message: err.message || "Internal Server Error",
  };
  if (err.details) payload.details = err.details;
  if (statusCode === 500) {
    console.error("[SERVER ERROR]", err);
  }
  return res.status(statusCode).json(payload);
});

module.exports = app;

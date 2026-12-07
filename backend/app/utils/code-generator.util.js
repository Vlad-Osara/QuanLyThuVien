const { COLLECTIONS } = require("./constants");

// Tăng và lấy số thứ tự cho bộ đếm MongoDB theo khóa.
async function nextSequence(db, key, session = null) {
  const options = {
    upsert: true,
    returnDocument: "after",
  };
  if (session) options.session = session;

  const res = await db
    .collection(COLLECTIONS.COUNTERS)
    .findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, options);
  return res.seq;
}

// Bổ sung số 0 ở đầu cho đủ độ rộng của mã.
function pad(num, width) {
  return String(num).padStart(width, "0");
}

// Ghép tiền tố và số thứ tự để cấp mã bản ghi. Được gọi từ audit-log.service.js,..
async function generateCode(db, prefix, counterKey, width = 6, session = null) {
  const seq = await nextSequence(db, counterKey, session);
  return `${prefix}${pad(seq, width)}`;
}

// Cấp mã đơn hàng số để tạo liên kết PayOS. Được gọi từ violation.service.js.
async function generateOrderCode(db, session = null) {
  // PayOS yêu cầu orderCode là số nguyên dương duy nhất (<= 9007199254740991)
  const seq = await nextSequence(db, "PAYOS_ORDER_CODE", session);
  return Number(`${Date.now().toString().slice(-6)}${String(seq).padStart(4, "0")}`);
}

// Tính thời điểm cuối ngày sau số ngày quy định. Được gọi từ borrow.service.js, cron.service.js, business-logic.test.js.
function endOfDayAfterDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 59, 999);
  return d;
}

// Dịch ngày gốc theo số ngày được truyền. Được gọi từ auth.service.js, borrow.service.js, cron.service.js, business-logic.test.js.
function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d;
}

module.exports = {
  nextSequence,
  generateCode,
  generateOrderCode,
  endOfDayAfterDays,
  addDays,
};

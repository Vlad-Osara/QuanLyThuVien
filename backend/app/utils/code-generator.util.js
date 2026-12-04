const { COLLECTIONS } = require("./constants");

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

function pad(num, width) {
  return String(num).padStart(width, "0");
}

async function generateCode(db, prefix, counterKey, width = 6, session = null) {
  const seq = await nextSequence(db, counterKey, session);
  return `${prefix}${pad(seq, width)}`;
}

async function generateOrderCode(db, session = null) {
  // PayOS yêu cầu orderCode là số nguyên dương duy nhất (<= 9007199254740991)
  const seq = await nextSequence(db, "PAYOS_ORDER_CODE", session);
  return Number(`${Date.now().toString().slice(-6)}${String(seq).padStart(4, "0")}`);
}

function endOfDayAfterDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 59, 999);
  return d;
}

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

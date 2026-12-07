const test = require("node:test");
const assert = require("node:assert/strict");

const config = require("../app/config");
const { buildSignature, verifyWebhookSignature } = require("../app/utils/payos.util");
const { endOfDayAfterDays, addDays } = require("../app/utils/code-generator.util");
const { BUSINESS_RULES } = require("../app/utils/constants");

// Kiểm tra hồi quy cho trường hợp «Business rules match specification Table 1».
test("Business rules match specification Table 1", () => {
  assert.equal(BUSINESS_RULES.MAX_ACTIVE_BORROWS, 3);
  assert.equal(BUSINESS_RULES.PICKUP_DEADLINE_DAYS, 3);
  assert.equal(BUSINESS_RULES.PICKUP_EXPIRE_CANCEL_DAYS, 7);
  assert.equal(BUSINESS_RULES.BORROW_DURATION_DAYS, 14);
  assert.equal(BUSINESS_RULES.MAX_RENEWALS, 1);
  assert.equal(BUSINESS_RULES.RENEWAL_EXTRA_DAYS, 7);
  assert.equal(BUSINESS_RULES.DAMAGE_TOTAL_LOSS_THRESHOLD, 20);
  assert.equal(BUSINESS_RULES.LATE_FEE_PER_DAY, 2000);
  assert.equal(BUSINESS_RULES.BLACKLIST_THRESHOLD, 3);
  assert.equal(BUSINESS_RULES.SOFT_DELETE_LOCK_DAYS, 30);
  assert.equal(BUSINESS_RULES.USER_PURGE_DAYS, 180);
  assert.equal(BUSINESS_RULES.CATALOG_PURGE_DAYS, 30);
});

// Kiểm tra hồi quy cho trường hợp «endOfDayAfterDays computes end of 3rd day accurately».
test("endOfDayAfterDays computes end of 3rd day accurately", () => {
  const base = new Date(2026, 10, 10, 9, 15, 0);
  const deadline = endOfDayAfterDays(base, 3);
  assert.equal(deadline.getFullYear(), 2026);
  assert.equal(deadline.getMonth(), 10);
  assert.equal(deadline.getDate(), 13);
  assert.equal(deadline.getHours(), 23);
  assert.equal(deadline.getMinutes(), 59);
  assert.equal(deadline.getSeconds(), 59);
});

// Kiểm tra hồi quy cho trường hợp «addDays adds 14 days for standard borrow duration».
test("addDays adds 14 days for standard borrow duration", () => {
  const start = new Date("2026-11-01T10:00:00.000Z");
  const due = addDays(start, 14);
  assert.equal(due.toISOString().slice(0, 10), "2026-11-15");
});

// Kiểm tra hồi quy cho trường hợp «PayOS webhook signature builder and verifier work consistently».
test("PayOS webhook signature builder and verifier work consistently", () => {
  config.payos.clientId = "test_client";
  config.payos.apiKey = "test_api";
  config.payos.checksumKey = "test_checksum_secret_key";

  const data = {
    orderCode: 123456,
    amount: 50000,
    description: "Nop phat VP-000001",
    reference: "FT2633600001",
  };
  const signature = buildSignature(data, config.payos.checksumKey);

  assert.equal(verifyWebhookSignature({ code: "00", data, signature }), true);
  assert.equal(
    verifyWebhookSignature({
      code: "00",
      data: { ...data, amount: 1000 },
      signature,
    }),
    false
  );
});

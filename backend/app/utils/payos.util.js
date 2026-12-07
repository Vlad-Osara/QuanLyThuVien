const crypto = require("crypto");
const config = require("../config");
const ApiError = require("../api-error");

// Kiểm tra bộ thông tin tích hợp PayOS.
function isPayosConfigured() {
  return (
    config.payos.clientId &&
    config.payos.apiKey &&
    config.payos.checksumKey &&
    !config.payos.clientId.startsWith("your_")
  );
}

/**
 * PayOS v2 checksum: sort keys alphabetically, join `key=value` with `&`, HMAC-SHA256 with checksumKey
 */
// Tạo chữ ký từ dữ liệu thanh toán và khóa checksum. Được gọi từ business-logic.test.js.
function buildSignature(dataObj, checksumKey) {
  const sortedKeys = Object.keys(dataObj).sort();
  const raw = sortedKeys
    .map((k) => {
      let val = dataObj[k];
      if (val === null || val === undefined) val = "";
      else if (typeof val === "object") val = JSON.stringify(val);
      return `${k}=${val}`;
    })
    .join("&");
  return crypto.createHmac("sha256", checksumKey).update(raw).digest("hex");
}

// Ký các trường của yêu cầu tạo liên kết thanh toán.
function createPaymentRequestSignature({ amount, cancelUrl, description, orderCode, returnUrl }) {
  return buildSignature(
    { amount, cancelUrl, description, orderCode, returnUrl },
    config.payos.checksumKey
  );
}

// Kiểm tra chữ ký của dữ liệu webhook PayOS. Được gọi từ violation.service.js, business-logic.test.js.
function verifyWebhookSignature(webhookBody) {
  if (!webhookBody || !webhookBody.data || !webhookBody.signature) {
    return false;
  }
  if (!isPayosConfigured()) {
    return false;
  }
  const expected = buildSignature(webhookBody.data, config.payos.checksumKey);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(String(webhookBody.signature), "hex")
    );
  } catch {
    return false;
  }
}

// Gọi PayOS để tạo liên kết thanh toán theo mã đơn. Được gọi từ violation.service.js.
async function createPaymentLink({ orderCode, amount, description, returnUrl, cancelUrl }) {
  if (!isPayosConfigured()) {
    throw new ApiError(
      503,
      "Cổng thanh toán PayOS chưa được cấu hình (PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY)."
    );
  }

  const cleanDesc = String(description || `Vi pham ${orderCode}`).slice(0, 25);
  const payload = {
    orderCode,
    amount: Math.round(Number(amount)),
    description: cleanDesc,
    returnUrl,
    cancelUrl,
  };
  payload.signature = createPaymentRequestSignature(payload);

  const response = await fetch(`${config.payos.apiUrl}/v2/payment-requests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": config.payos.clientId,
      "x-api-key": config.payos.apiKey,
    },
    body: JSON.stringify(payload),
  });

  const json = await response.json();
  if (!response.ok || json.code !== "00" || !json.data) {
    throw new ApiError(
      502,
      `Không thể tạo liên kết thanh toán PayOS: ${json.desc || response.statusText}`
    );
  }

  return {
    paymentLinkId: json.data.paymentLinkId,
    checkoutUrl: json.data.checkoutUrl,
    qrCode: json.data.qrCode,
    accountNumber: json.data.accountNumber,
    accountName: json.data.accountName,
    bin: json.data.bin,
    amount: json.data.amount,
    orderCode: json.data.orderCode,
    status: json.data.status,
  };
}

// Yêu cầu PayOS hủy liên kết của mã đơn. Được gọi từ violation.service.js.
async function cancelPaymentLink(orderCode, reason = "Tạo liên kết thanh toán mới") {
  if (!isPayosConfigured() || !orderCode) return null;
  try {
    const response = await fetch(`${config.payos.apiUrl}/v2/payment-requests/${orderCode}/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": config.payos.clientId,
        "x-api-key": config.payos.apiKey,
      },
      body: JSON.stringify({ cancellationReason: reason }),
    });
    return await response.json();
  } catch (err) {
    console.warn(`Không thể hủy liên kết PayOS cũ (${orderCode}):`, err.message);
    return null;
  }
}

module.exports = {
  isPayosConfigured,
  buildSignature,
  verifyWebhookSignature,
  createPaymentLink,
  cancelPaymentLink,
};

const nodemailer = require("nodemailer");
const config = require("../config");

function isSmtpConfigured() {
  return (
    config.smtp.host &&
    config.smtp.user &&
    config.smtp.pass &&
    !config.smtp.user.startsWith("your_")
  );
}

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (!isSmtpConfigured()) return null;

  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
  return transporter;
}

async function sendOtpEmail(toEmail, otpCode, recipientName = "Người dùng") {
  const mailer = getTransporter();
  const subject = "[Thư viện] Mã OTP đặt lại mật khẩu";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #bfdbfe; border-radius: 10px; overflow: hidden;">
      <div style="background: #0f2d5c; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Hệ thống Quản lý Thư viện</h2>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #1e293b;">
        <p>Xin chào <strong>${recipientName}</strong>,</p>
        <p>Bạn vừa yêu cầu đặt lại mật khẩu tài khoản thư viện. Mã OTP xác nhận của bạn là:</p>
        <div style="background: #eff6ff; border: 1px dashed #2563eb; border-radius: 8px; padding: 14px; text-align: center; margin: 18px 0;">
          <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #1d4ed8;">${otpCode}</span>
        </div>
        <p style="font-size: 13px; color: #475569;">Mã có hiệu lực trong <strong>10 phút</strong> và chỉ sử dụng được một lần. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
      </div>
    </div>
  `;

  if (!mailer) {
    console.warn(`[SMTP CHƯA CẤU HÌNH] OTP cho ${toEmail}: ${otpCode}`);
    return { delivered: false, devOtp: config.app.env !== "production" ? otpCode : undefined };
  }

  await mailer.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject,
    html,
  });

  return { delivered: true };
}

module.exports = {
  isSmtpConfigured,
  sendOtpEmail,
};

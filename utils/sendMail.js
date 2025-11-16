require("dotenv").config();
// /utils/sendMail.js
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || "smtp.gmail.com",
  port: process.env.MAIL_PORT ? Number(process.env.MAIL_PORT) : 587,
  secure: (process.env.MAIL_SECURE === "true") || false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

/**
 * sendMail - reusable
 * @param {Object} options { to, subject, html, text, cc, bcc, attachments }
 */
async function sendMail(options = {}) {
  const { to, subject, html, text, cc, bcc, attachments } = options;
  try {
    const info = await transporter.sendMail({
      from: `"ManaRide" <${process.env.MAIL_USER}>`,
      to,
      cc,
      bcc,
      subject,
      text,
      html,
      attachments,
    });
    console.log("Email sent:", info.messageId);
    return { success: true, info };
  } catch (err) {
    console.error("sendMail error:", err);
    return { success: false, error: err };
  }
}

module.exports = sendMail;

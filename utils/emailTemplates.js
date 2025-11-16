// /utils/emailTemplates.js

/**
 * Generate a responsive, inline-styled HTML email.
 * `data` can contain { title, preheader, greeting, bodyHtml, ctaText, ctaUrl, footerNote }
 */
function generateEmailHtml(data = {}) {
  const {
    title = "Notification from ManaRide",
    preheader = "",
    greeting = "Hello,",
    bodyHtml = "<p>This is the email body.</p>",
    ctaText = null,
    ctaUrl = null,
    footerNote = "If you didn't expect this email, please ignore it.",
    companyName = "ManaRide",
    logoUrl = null, // optional logo URL
  } = data;

  // Inline styles - keep simple and email-client safe
  const style = {
    bodyBg: "#f4f6f8",
    containerBg: "#ffffff",
    accent: "#FF6F00",
    text: "#333333",
    smallText: "#888888",
    borderRadius: "8px",
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
  };

  // Preheader: hidden preview text
  const preheaderHtml = preheader
    ? `<span style="display:none!important;visibility:hidden;mso-hide:all;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(preheader)}</span>`
    : "";

  // Logo HTML (optional)
  const logoHtml = logoUrl
    ? `<div style="text-align:center;padding:16px 0;">
         <img src="${logoUrl}" alt="${escapeHtml(companyName)}" style="max-width:120px;height:auto;display:block;margin:0 auto;" />
       </div>`
    : "";

  // CTA button
  const ctaHtml = ctaText && ctaUrl
    ? `<div style="text-align:center;margin:20px 0;">
         <a href="${escapeAttr(ctaUrl)}" target="_blank" rel="noopener" style="display:inline-block;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;background:${style.accent};color:#fff;">
           ${escapeHtml(ctaText)}
         </a>
       </div>`
    : "";

  // Full HTML
  const html = `
    <!doctype html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>${escapeHtml(title)}</title>
    </head>
    <body style="margin:0;padding:20px;background:${style.bodyBg};font-family:${style.fontFamily};">
      ${preheaderHtml}
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;background:${style.containerBg};border-radius:${style.borderRadius};overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,0.06);">
              
              <tr>
                <td style="padding:20px 24px 0;">
                  ${logoHtml}
                </td>
              </tr>

              <tr>
                <td style="padding:12px 24px;border-bottom:1px solid #efefef;">
                  <h1 style="margin:0;font-size:20px;color:${style.text};font-weight:700;">${escapeHtml(title)}</h1>
                </td>
              </tr>

              <tr>
                <td style="padding:18px 24px 8px;color:${style.text};font-size:15px;line-height:1.5;">
                  <p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
                  <div style="margin-bottom:6px;">
                    ${bodyHtml}
                  </div>
                  ${ctaHtml}
                </td>
              </tr>

              <tr>
                <td style="padding:14px 24px 20px;border-top:1px solid #efefef;">
                  <p style="margin:0;font-size:13px;color:${style.smallText};">
                    ${escapeHtml(footerNote)}
                  </p>
                  <p style="margin:8px 0 0;font-size:13px;color:${style.smallText};">
                    &copy; ${new Date().getFullYear()} ${escapeHtml(companyName)}. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  return html;
}

/** Helper: escape HTML to avoid injection when inserting text */
function escapeHtml(str) {
  if (!str && str !== 0) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Helper: escape for attributes (minimal) */
function escapeAttr(str) {
  if (!str && str !== 0) return "";
  return String(str).replace(/"/g, "%22");
}

/** Plain-text fallback generator */
function generatePlainText(data = {}) {
  const { title = "Notification", greeting = "Hello,", plainBody = "" } = data;
  const lines = [];
  lines.push(title);
  lines.push("");
  lines.push(greeting);
  lines.push("");
  lines.push(stripTags(plainBody || ""));
  lines.push("");
  lines.push("— ManaRide");
  return lines.join("\n");
}

/** Very small HTML tag stripper for text fallback */
function stripTags(html = "") {
  return String(html).replace(/<[^>]*>/g, "").replace(/\s{2,}/g, " ").trim();
}

module.exports = {
  generateEmailHtml,
  generatePlainText,
};

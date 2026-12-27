import { getBranding } from "./settings";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function cleanHeaderValue(value: string): string {
  return value.replace(/[\r\n<>",]+/g, " ").trim().slice(0, 120);
}

export async function smtpConfigured(): Promise<boolean> {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM?.trim());
}

/**
 * TCP SMTP is unavailable on Cloudflare Workers; sends via Resend HTTP API when configured.
 */
export async function sendMail(msg: EmailMessage): Promise<{ delivered: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  if (!apiKey || !from) {
    console.warn("[mail] RESEND_API_KEY / RESEND_FROM not set; skipped email delivery.");
    return { delivered: false };
  }
  const branding = await getBranding().catch(() => null);
  const safeName = branding?.appName ? cleanHeaderValue(branding.appName) : "";
  const sender = safeName && !from.includes("<") ? `${safeName} <${from}>` : from;
  const subject = msg.subject.replace(/[\r\n]+/g, " ").trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: sender, to: [msg.to], subject, html: msg.html, text: msg.text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email delivery failed (${res.status}).`);
  return { delivered: true };
}

export async function actionEmail(opts: {
  to: string;
  subject: string;
  heading: string;
  intro: string;
  buttonLabel: string;
  url: string;
  footer?: string;
}): Promise<{ delivered: boolean }> {
  let safeUrl = "";
  try {
    const u = new URL(opts.url);
    if (u.protocol === "https:" || u.protocol === "http:") safeUrl = u.toString();
  } catch {
    safeUrl = "";
  }
  if (!safeUrl) throw new Error("Invalid email action URL.");

  const brand = await getBranding();
  const footer = opts.footer ?? "If you didn't request this, you can ignore this email.";
  const html = `<!doctype html><html><body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;padding:32px">
      <tr><td style="font-size:18px;font-weight:bold;color:#111827">${escapeHtml(brand.appName)}</td></tr>
      <tr><td style="padding-top:24px;font-size:20px;font-weight:bold;color:#111827">${escapeHtml(opts.heading)}</td></tr>
      <tr><td style="padding-top:12px;font-size:15px;line-height:22px;color:#374151">${escapeHtml(opts.intro)}</td></tr>
      <tr><td style="padding-top:24px"><a href="${escapeHtml(safeUrl)}" style="display:inline-block;background:${escapeHtml(brand.primaryColor)};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${escapeHtml(opts.buttonLabel)}</a></td></tr>
      <tr><td style="padding-top:24px;font-size:12px;color:#6b7280;word-break:break-all">Or open this link: ${escapeHtml(safeUrl)}</td></tr>
      <tr><td style="padding-top:16px;font-size:12px;color:#6b7280">${escapeHtml(footer)}</td></tr>
    </table>
  </td></tr></table></body></html>`;
  const text = `${opts.heading}\n\n${opts.intro}\n\n${opts.buttonLabel}: ${safeUrl}\n\n${footer}`;
  return sendMail({ to: opts.to, subject: opts.subject, html, text });
}

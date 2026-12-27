import { NextResponse } from "next/server";
import { ApiError, requireApiSuperAdmin, route } from "@/lib/api";
import { sendMail, smtpConfigured } from "@/lib/mail";

// Sends a test email via Resend HTTP API to the signed-in super admin
export const POST = route(async () => {
  const session = await requireApiSuperAdmin();
  if (!(await smtpConfigured())) {
    throw new ApiError(400, "Set RESEND_API_KEY and RESEND_FROM in Cloudflare secrets first.");
  }
  let delivered = false;
  try {
    const res = await sendMail({
      to: session.user.email,
      subject: "Email delivery test",
      text: "Your Resend email settings work. Verifications and invitations will be delivered.",
      html: "<p>Your Resend email settings work. Verifications and invitations will be delivered.</p>",
    });
    delivered = res.delivered;
  } catch (err) {
    console.error("[admin/smtp-test]", err);
    throw new ApiError(502, "Could not send test email. Check RESEND_API_KEY and sender domain.");
  }
  if (!delivered) throw new ApiError(503, "Email delivery is not configured.");
  return NextResponse.json({ ok: true, to: session.user.email });
});

import nodemailer from "nodemailer";

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Notification Service (Phase 2 Email adapter).
 * Uses SMTP if configured in environment variables; otherwise logs cleanly in dev.
 */
export async function sendEmailNotification(payload: EmailPayload): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[Dawwar Email Service - Dev Log] To: ${payload.to} | Subject: ${payload.subject} | ${payload.text}`
      );
    }
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"منصة دوّر" <noreply@dawwar.eg>',
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return true;
  } catch (err) {
    console.error("[Dawwar Email Service] Failed to send email:", err);
    return false;
  }
}

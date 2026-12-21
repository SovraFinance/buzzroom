import nodemailer from "nodemailer";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface MailResult {
  sent: boolean;
  reason?: "SMTP_NOT_CONFIGURED" | "SEND_FAILED";
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT ?? 587) === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASSWORD
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined,
    });
  }
  return transporter;
}

/**
 * Sends email through the configured SMTP provider.
 * When no provider is configured the call is skipped and reported honestly —
 * the app never pretends an email was delivered.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  if (!isMailConfigured()) {
    console.info(`[mail] SMTP not configured — skipped sending "${message.subject}" to ${message.to}`);
    return { sent: false, reason: "SMTP_NOT_CONFIGURED" };
  }
  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM ?? "BUZZROOM <no-reply@localhost>",
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { sent: true };
  } catch (error) {
    console.error("[mail] send failed", error);
    return { sent: false, reason: "SEND_FAILED" };
  }
}

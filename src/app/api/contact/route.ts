import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { contactSchema } from "@/lib/validation";
import { assertSameOrigin, enforceRateLimit } from "@/lib/http";
import { sendMail, isMailConfigured } from "@/lib/mail";
import { getClientIp } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const csrf = assertSameOrigin(request);
  if (csrf) return csrf;
  const limited = enforceRateLimit(request, "contact", 5, 60_000);
  if (limited) return NextResponse.json({ ok: false, message: "Too many messages — try again shortly." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Please fill in all fields.";
    return NextResponse.json({ ok: false, message: first }, { status: 400 });
  }
  const { name, email, subject, message } = parsed.data;

  // Honeypot filled → silently accept but discard (bot bait)
  const website = (body as Record<string, unknown> | null)?.website;
  if (typeof website === "string" && website.length > 0) {
    return NextResponse.json({ ok: true, message: "Message received." });
  }

  await prisma.contactSubmission.create({
    data: {
      name,
      email,
      subject,
      message,
      ipAddress: getClientIp(request.headers),
      userAgent: request.headers.get("user-agent") ?? undefined,
    },
  });

  const notifyTo = process.env.CONTACT_NOTIFY_EMAIL;
  if (notifyTo && isMailConfigured()) {
    const mail = await sendMail({
      to: notifyTo,
      subject: `[BUZZROOM contact] ${subject}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });
    if (!mail.sent) console.info("[contact] notification not sent:", mail.reason);
  }

  return NextResponse.json({ ok: true, message: "Message received — the editors will get back to you." });
}

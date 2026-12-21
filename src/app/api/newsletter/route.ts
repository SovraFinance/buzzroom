import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { newsletterPublicSchema } from "@/lib/validation";
import { assertSameOrigin, enforceRateLimit } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { logAudit } from "@/lib/audit";
import { siteUrl } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const csrf = assertSameOrigin(request);
  if (csrf) return csrf;
  const limited = enforceRateLimit(request, "newsletter", 6, 60_000);
  if (limited) return NextResponse.json({ ok: false, message: "Too many attempts — try again in a minute." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = newsletterPublicSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
  }
  const { email, name } = parsed.data;

  let created;
  try {
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      if (existing.status === "UNSUBSCRIBED") {
        await prisma.newsletterSubscriber.update({
          where: { email },
          data: { status: "SUBSCRIBED", unsubscribedAt: null, name: name ?? existing.name },
        });
        return NextResponse.json({ ok: true, message: "Welcome back — resubscribed." });
      }
      return NextResponse.json({ ok: true, message: "You're already subscribed. Nice." });
    }

    created = await prisma.newsletterSubscriber.create({
      data: { email, name, source: "website" },
    });
  } catch (error) {
    console.error("[newsletter] subscribe failed", error);
    return NextResponse.json({ ok: false, message: "Could not subscribe right now — try again." }, { status: 500 });
  }

  const unsubscribeUrl = `${siteUrl()}/newsletter/unsubscribe?token=${created.id}`;
  const mail = await sendMail({
    to: email,
    subject: "Welcome to the BUZZROOM newsletter",
    text: `You're in. Expect stories that move the internet — one email a week. Unsubscribe: ${unsubscribeUrl}`,
    html: `<p>You're in. Expect stories that move the internet — one email a week.</p><p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`,
  });
  if (!mail.sent) {
    console.info("[newsletter] welcome email not sent:", mail.reason);
  }

  await logAudit({ action: "newsletter.subscribe", entityType: "NewsletterSubscriber", metadata: { email, source: "website" } });
  return NextResponse.json({ ok: true, message: "You're in. One email a week, zero spam." });
}

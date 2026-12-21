import { NextRequest, NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/lib/validation";
import { assertSameOrigin, enforceRateLimit } from "@/lib/http";
import { requestPasswordReset } from "@/lib/actions/admin";

export async function POST(request: NextRequest) {
  const csrf = assertSameOrigin(request);
  if (csrf) return csrf;
  const limited = enforceRateLimit(request, "pw-reset", 5, 10 * 60_000);
  if (limited) return NextResponse.json({ ok: false, message: "Too many attempts — try later." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Enter a valid email." }, { status: 400 });

  const result = await requestPasswordReset(parsed.data.email);
  return NextResponse.json(result);
}

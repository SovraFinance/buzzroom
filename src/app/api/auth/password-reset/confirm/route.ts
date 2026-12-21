import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, enforceRateLimit } from "@/lib/http";
import { resetPasswordSchema } from "@/lib/validation";
import { resetPassword } from "@/lib/actions/admin";

export async function POST(request: NextRequest) {
  const csrf = assertSameOrigin(request);
  if (csrf) return csrf;
  const limited = enforceRateLimit(request, "pw-reset-confirm", 10, 10 * 60_000);
  if (limited) return NextResponse.json({ ok: false, message: "Too many attempts." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message }, { status: 400 });
  const result = await resetPassword(parsed.data.token, parsed.data.password);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}

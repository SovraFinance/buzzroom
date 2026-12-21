import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { getApiUser, type SessionUser } from "@/lib/session";
import { hasPermission, type PermissionKey } from "@/lib/permissions";

/** CSRF defense for mutating route handlers: verify same-origin. */
export function assertSameOrigin(request: NextRequest): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null; // same-origin form posts / fetches always send Origin in modern browsers
  try {
    const host = request.headers.get("host");
    if (new URL(origin).host !== host) {
      return NextResponse.json({ error: "Cross-origin request blocked" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  return null;
}

export async function requireApiPermission(
  request: NextRequest,
  key: PermissionKey,
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getApiUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  if (!hasPermission(user.role, key)) {
    return { error: NextResponse.json({ error: "You do not have permission for this action" }, { status: 403 }) };
  }
  return { user };
}

export function enforceRateLimit(
  request: NextRequest,
  scope: string,
  limit: number,
  windowMs: number,
): NextResponse | null {
  const ip = getClientIp(request.headers);
  const result = rateLimit(`${scope}:${ip}`, limit, windowMs);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
    );
  }
  return null;
}

export function parseJson<T>(request: NextRequest): Promise<T | null> {
  return request
    .json()
    .then((v) => v as T)
    .catch(() => null);
}

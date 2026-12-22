import { NextResponse } from "next/server";

/**
 * Deterministic logout: a navigation response with explicit Set-Cookie clears
 * for every Auth.js cookie. Navigation Set-Cookie headers are always applied by
 * the browser (unlike fetch-based clears in some Auth.js/browser combinations).
 * GET is safe here: logging out is not a sensitive state change.
 */
export async function GET() {
  const response = new NextResponse(null, { status: 302, headers: { Location: "/admin/login" } });
  const expired = new Date(0);
  const prefixes = ["authjs", "__Secure-authjs"];
  const suffixes = [
    "session-token",
    "session-token.0",
    "session-token.1",
    "session-token.2",
    "callback-url",
    "csrf-token",
  ];
  for (const prefix of prefixes) {
    for (const suffix of suffixes) {
      const isSecure = prefix.startsWith("__Secure-");
      response.cookies.set({
        name: `${prefix}.${suffix}`,
        value: "",
        path: "/",
        expires: expired,
        httpOnly: true,
        sameSite: "lax",
        ...(isSecure ? { secure: true } : {}),
      });
    }
  }
  return response;
}

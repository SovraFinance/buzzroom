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
  const names = [
    "authjs.session-token",
    "authjs.session-token.0",
    "authjs.session-token.1",
    "authjs.session-token.2",
    "authjs.callback-url",
    "authjs.csrf-token",
  ];
  for (const name of names) {
    response.cookies.set({ name, value: "", path: "/", expires: expired, httpOnly: true, sameSite: "lax" });
  }
  return response;
}

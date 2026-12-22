import { NextResponse } from "next/server";

/**
 * Deterministic logout: a navigation response with explicit Set-Cookie clears
 * for every Auth.js cookie. Navigation Set-Cookie headers are always applied by
 * the browser (unlike fetch-based clears in some Auth.js/browser combinations).
 * GET is safe here: logging out is not a sensitive state change.
 */
export async function GET() {
  // Return a 200 page (not a redirect): Set-Cookie deletions are committed with the
  // document response, then the page navigates to /admin/login. A 302 chain proved
  // unreliable on production (the deletion could be dropped along the redirect).
  const response = new NextResponse(
    `<!doctype html><meta charset="utf-8"><title>Signing out…</title><p style="font-family:system-ui">Signing out…</p><script>location.replace("/admin/login");</script><noscript><a href="/admin/login">Continue to sign in</a></noscript>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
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

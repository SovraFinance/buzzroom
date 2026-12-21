import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;

  const isProtectedPage =
    path.startsWith("/admin") && !PUBLIC_ADMIN_PATHS.some((p) => path.startsWith(p));

  if (isProtectedPage && !req.auth) {
    const login = new URL("/admin/login", nextUrl.origin);
    login.searchParams.set("callbackUrl", path + nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (path.startsWith("/api/admin") && !req.auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};

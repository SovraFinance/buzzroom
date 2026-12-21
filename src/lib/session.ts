import { auth } from "@/lib/auth";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  authorId?: string | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name ?? "User",
    role: session.user.role,
  };
}

/** For server actions / RSC: redirects to login when unauthenticated. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePermission(key: PermissionKey): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasPermission(user.role, key)) redirect("/admin?denied=" + encodeURIComponent(key));
  // Verify the account is still active and resolve the linked author profile
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { isActive: true, role: true, authorProfile: { select: { id: true } } },
  });
  if (!dbUser || !dbUser.isActive) redirect("/admin/login");
  return { ...user, role: dbUser.role, authorId: dbUser.authorProfile?.id ?? null };
}

/** For route handlers: returns the user or a plain null; handlers craft responses. */
export async function getApiUser(): Promise<SessionUser | null> {
  return getSessionUser();
}

export function apiForbidden(key: PermissionKey, role?: UserRole): boolean {
  return !hasPermission(role, key);
}

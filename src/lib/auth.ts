import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { authConfig } from "./auth.config";
import { logAudit, AUDIT_ACTIONS } from "./audit";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "BUZZROOM account",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.isActive) {
          await logAudit({
            action: AUDIT_ACTIONS.LOGIN_FAILED,
            entityType: "User",
            metadata: { email, reason: "unknown_or_inactive" },
            ipAddress: request?.headers?.get("x-forwarded-for") ?? null,
          });
          return null;
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
          await logAudit({
            userId: user.id,
            action: AUDIT_ACTIONS.LOGIN_FAILED,
            entityType: "User",
            entityId: user.id,
            metadata: { email, reason: "locked" },
          });
          return null;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          const failed = user.failedLoginAttempts + 1;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: failed,
              lockedUntil: failed >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
            },
          });
          await logAudit({
            userId: user.id,
            action: AUDIT_ACTIONS.LOGIN_FAILED,
            entityType: "User",
            entityId: user.id,
            metadata: { email, reason: "bad_password", failedAttempts: failed },
          });
          return null;
        }

        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
        });
        await logAudit({ userId: user.id, action: AUDIT_ACTIONS.LOGIN, entityType: "User", entityId: user.id });

        return { id: user.id, email: user.email, name: user.name, image: null, role: user.role };
      },
    }),
  ],
});

# BUZZROOM — Security

## Authentication

- **Auth.js (next-auth v5)** with credentials login; **JWT sessions** in httpOnly,
  sameSite cookies signed with `AUTH_SECRET`.
- Passwords hashed with **bcrypt (cost 12)**. Minimum length 10 for admin-set passwords.
- **Account lockout:** 5 failed attempts → 15-minute lock; failures and locks are audit-logged.
- Password reset uses single-use, sha-256-hashed, 30-minute tokens; the request endpoint is
  rate-limited and returns a uniform response to prevent account enumeration. Without SMTP
  configured, the reset link is surfaced to the requesting admin UI + server logs instead of
  pretending an email was sent.

## Authorization

- **Route level:** `middleware.ts` protects `/admin/**` (except auth pages) and `/api/admin/**`.
- **Action level:** every server action and API route resolves the session, then checks
  `hasPermission(role, key)` against a code-first permission catalogue (`lib/permissions.ts`).
- **Object level:** `lib/article-access.ts` enforces per-article rules — authors edit only
  their own drafts/submissions; contributors only while revisions are requested; review and
  publish actions require explicit permissions; ownership is checked server-side.
- The permission catalogue is mirrored into the `roles`/`permissions` tables for reference
  and future dynamic configuration.

## Input validation & injection safety

- Every mutation validates with **zod** schemas before touching Prisma.
- All DB access goes through **Prisma** (parameterized queries) — no raw SQL string building.
- Article HTML is staff-authored but still sanitized server-side on save
  (`sanitizeArticleHtml` strips scripts, non-allowlisted iframes, `on*=` handlers,
  `javascript:` URLs) — defense in depth.
- React escapes all rendered content; `dangerouslySetInnerHTML` is used only for the
  sanitized article body and JSON-LD that we serialize ourselves.

## File upload security

`/api/admin/media/upload` (requires `media:upload`):

1. Extension allow-list (jpg/jpeg/png/webp/gif/mp4).
2. Size limit 25 MB, non-empty.
3. Declared MIME allow-list.
4. **Magic-byte verification** — the file's actual bytes must match its declared type.
5. Extension↔MIME agreement check.
6. Files stored **outside the web root** via the storage adapter and served only through
   `/api/media/[id]` with `Content-Type` pinned to the DB record and `X-Content-Type-Options: nosniff`
   — uploaded files are never executed or user-controllable in type.

## Rate limiting & abuse

- In-memory fixed-window limiter (`lib/rate-limit.ts`) on: search, newsletter, contact,
  password reset, view tracking. Single-node scope by design; swap for Redis when scaling
  horizontally (one file).
- Contact form includes a **honeypot** field (bots fill it; submissions are silently dropped).
- Login has both rate-limiting UX and account lockout.

## CSRF & headers

- Server Actions are origin-checked by Next.js; mutating route handlers additionally verify
  the `Origin`/`Host` pair (`assertSameOrigin`).
- Security headers via `next.config.ts`: `X-Frame-Options: SAMEORIGIN`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera/mic/geolocation off).
- A strict CSP is intentionally not enabled by default (Next.js inline bootstrap scripts
  require nonces); see the Next.js CSP guide if you want to add one.

## Auditability

`AuditLog` records (with user + IP where available): logins and failures, article
create/update/submit/approve/publish/schedule/unpublish/archive/delete/duplicate, category/
tag/author/media/user CRUD, settings and homepage changes, newsletter exports, inbox actions.
Viewable at `/admin/audit` (Super Admin + Admin).

## Secrets & data hygiene

- `.env` is git-ignored; `.env.example` documents every variable without real values.
- No secrets in client bundles: everything sensitive lives in server-only modules.
- Demo credentials exist **only in development** hints and must be rotated before launch.
- Unpublished articles are excluded from every public query, sitemap, RSS and search —
  verified by automated tests.

## Known trade-offs (documented honestly)

- Rate limiting is per-instance (memory) — add Redis for multi-node.
- No image processing/CDN transformations built-in — `next/image` handles optimization.
- CSP not enabled by default.
- The demo seed contains known demo credentials (development only).

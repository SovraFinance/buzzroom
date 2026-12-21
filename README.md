# BUZZROOM — Stories That Move The Internet.

A complete, production-quality digital media publication platform with a full editorial CMS.
Built as a flagship demonstration for a digital web development studio: one core publishing
system that can be customized per client (news publishers, magazines, culture brands).

> ⚠️ **All demo content (articles, authors, quotes, statistics) is fictional sample material**
> created to showcase the platform. This is clearly labeled on the public site.

## Products

1. **Public website** — a Gen Z, internet-native digital magazine with hero layouts, trending
   ticker, category discovery, article reading experience, search, newsletter and contact.
2. **Editorial CMS (`/admin`)** — authentication, dashboard, articles with a rich Tiptap editor,
   media library, categories, tags, authors, homepage configuration, newsletter, contact inbox,
   users & roles, settings, audit log, and server-side scheduled publishing.

## Tech stack

| Layer      | Choice |
| ---------- | ------ |
| Framework  | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling    | Tailwind CSS v4, custom brand token system |
| Motion     | Framer Motion |
| Icons      | Lucide React |
| Database   | PostgreSQL + Prisma ORM |
| Editor     | Tiptap (headings, lists, quotes, links, images, video embeds, alignment, undo/redo) |
| Validation | Zod (every mutation, server-side) |
| Auth       | Auth.js (next-auth v5) — JWT sessions, credentials, account lockout |
| E2E tests  | Playwright (Chromium) |

## Quick start

```bash
# 1. install
npm install

# 2. configure environment
cp .env.example .env        # then edit DATABASE_URL, AUTH_SECRET, etc.

# 3. database
npx prisma migrate deploy   # apply migrations
npm run seed                # demo content (25+ articles, 7 categories, 6 authors…)

# 4. run
npm run dev                 # http://localhost:3000  (CMS: /admin)
```

### Demo CMS accounts (seeded)

| Role         | Email                      | Password          |
| ------------ | -------------------------- | ----------------- |
| Super Admin  | superadmin@buzzroom.test   | `Admin!2026`      |
| Admin        | admin@buzzroom.test        | `Admin!2026`      |
| Editor       | editor@buzzroom.test       | `Editor!2026`     |
| Author       | author@buzzroom.test       | `Author!2026`     |
| Contributor  | contributor@buzzroom.test  | `Contributor!2026`|
| Media Manager| media@buzzroom.test        | `Media!2026`      |

The login screen shows these hints **only in development**. Change all passwords before any
production deployment (Users → edit → set new password).

## Scripts

```bash
npm run dev          # development server
npm run build        # production build (webpack)
npm run start        # production server
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run seed         # (re)seed demo content
npm run db:reset     # drop + migrate + seed
npm run test:e2e     # Playwright suite (builds must exist: npm run build first)
npx prisma studio    # inspect the database
```

## Environment variables

See [.env.example](./.env.example) for the full annotated list:

- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — session signing secret (`openssl rand -base64 32`)
- `AUTH_URL` — canonical site URL
- `CRON_SECRET` — bearer token for `/api/cron/publish-scheduled`
- `MEDIA_STORAGE_DRIVER` / `MEDIA_STORAGE_DIR` — media storage adapter
- `SMTP_HOST/PORT/USER/PASSWORD`, `EMAIL_FROM`, `CONTACT_NOTIFY_EMAIL` — optional email delivery
  (when unset the app runs without email and **reports this honestly** in the admin UI)

## Documentation

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — system & code architecture
- [docs/DATABASE.md](./docs/DATABASE.md) — schema, relations, indexes, seeding
- [docs/CMS_GUIDE.md](./docs/CMS_GUIDE.md) — editorial workflows for non-technical staff
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — hosting, storage, backups, cron
- [docs/SECURITY.md](./docs/SECURITY.md) — auth, permissions, upload safety, hardening

## Testing

```bash
npm run build        # required once — E2E runs against the production server
npm run test:e2e     # spins up `next start -p 3100` and runs the suite
```

Covers: public pages, auth (success/failure/lockout-redirect), the **full 14-step editorial
lifecycle** (category → author → upload → write → draft → submit → approve → publish → homepage →
edit → verify → unpublish → verify removal), permission boundaries, media upload validation,
duplicate slugs, scheduled auto-publishing (server-side), homepage configuration, inbox,
newsletter export and the audit log.

## Reusing this core for client projects

The platform is deliberately client-agnostic: branding tokens live in `globals.css` +
`settings.brand`, the homepage composition is database-driven (`HomepageConfiguration`), and all
copy (site name, tagline, socials, SEO defaults) is editable in the CMS. A new client site = new
database + settings + categories + theme adjustments, no code forks.

# BUZZROOM — The Internet Has A Lot To Say.

**Live demo: https://buzzroom-plum.vercel.app** · **Studio (CMS): https://buzzroom-plum.vercel.app/admin**

A complete, production-quality **digital culture & entertainment platform** with a full editorial CMS.
Built as a flagship demonstration for a digital web development studio: one core publishing system
that can be customized per client (media brands, entertainment magazines, internet culture publications).

> ⚠️ **All demo content (articles, authors, quizzes, events, statistics) is fictional sample material**
> created to showcase the platform. This is clearly labeled on the public site.

## Deployment

| Piece | Provider | Detail |
|---|---|---|
| Hosting | Vercel | Next.js 15, `main` branch auto-deploys |
| Database | Neon PostgreSQL 18 | pooled connection, `sslmode=require` |
| Media storage | Neon (`media_blobs` bytea table) | `MEDIA_STORAGE_DRIVER=database` — no temp filesystem |
| Scheduled publishing | Vercel Cron (daily) | `/api/cron/publish-scheduled` + in-process worker |

Production env vars (set in Vercel dashboard, never committed): `DATABASE_URL`, `AUTH_SECRET`,
`NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, `MEDIA_STORAGE_DRIVER=database`.

To redeploy: `git push` to `main` (if Vercel Git integration is connected) or `vercel deploy --prod`.

## Products

1. **Public website** — a Gen Z, internet-native media destination: animated hero, Buzz Now trending
   board, Culture Club (Music / Movies & TV / Celebrity / Gaming / Pop Culture tabs), Internet Things,
   The Feed (load-more), **Quick Reads** microblog carousel, **Playground** quizzes (personality +
   trivia engines with attempt tracking), **What's On** events with ticket links, **Watch This** video
   hub with YouTube embeds and social links, newsletter and contact.
2. **BUZZROOM STUDIO (`/admin`)** — authentication, dashboard, articles with a rich Tiptap editor,
   media library, categories, tags, authors, **microblog editor with slide management**, **quiz
   builder (questions, answers, scoring, results)**, **event manager**, **video manager**, homepage
   configuration, newsletter, contact inbox, users & roles, settings, audit log, and server-side
   scheduled publishing.

## Tech stack

| Layer      | Choice |
| ---------- | ------ |
| Framework  | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling    | Tailwind CSS v4, custom brand token system (purple/lime/tangerine/blue/pink/cream/navy) |
| Motion     | Framer Motion (scroll reveals, hero entrance, carousels, reduced-motion aware) |
| Icons      | Lucide React |
| Database   | PostgreSQL + Prisma ORM |
| Editor     | Tiptap (headings, lists, quotes, links, images, video embeds, alignment, undo/redo) |
| Validation | Zod (every mutation, server-side) |
| Auth       | Auth.js (next-auth v5) — JWT sessions, credentials, account lockout |
| E2E tests  | Playwright (Chromium) |

## Brand system

| Token | Value |
| ----- | ----- |
| Electric Purple | `#7657FF` |
| Neon Lime | `#D9FF57` |
| Tangerine | `#FF713D` |
| Electric Blue | `#4263FF` |
| Hot Pink | `#FF65B7` |
| Warm Cream | `#F8F6EF` |
| Deep Navy | `#15152A` (light) · `#11111D` / `#1C1B2B` (dark) |

Fonts: Space Grotesk (display), Plus Jakarta Sans (body), Archivo Black (oversized headlines).

## Quick start

```bash
# 1. install
npm install

# 2. configure environment
cp .env.example .env        # then edit DATABASE_URL, AUTH_SECRET, etc.

# 3. database
npx prisma migrate deploy   # apply migrations
npm run seed                # demo content (30 articles, 5 microblogs, 3 quizzes, 5 events, 8 videos…)

# 4. run
npm run dev                 # http://localhost:3000  (Studio: /admin)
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
- `NEXT_PUBLIC_SITE_URL` — canonical site URL (leave `AUTH_URL` unset unless it matches the public origin exactly)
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

Covers: public pages (all sections + new content types), auth (success/failure/lockout-redirect),
permission boundaries, media upload validation, duplicate slugs, scheduled auto-publishing
(server-side), homepage configuration, inbox, newsletter export, the audit log, the **full
publishing lifecycle** (article with cover upload → draft → publish → homepage → editor update →
public reflects change → microblog → quiz plays end-to-end → event) and the editorial
submit/approve/publish workflow.

## Reusing this core for client projects

The next generation of digital culture and entertainment magazines. This reference build demonstrates
a complete publishing system that can be licensed and customized per client: media brands,
entertainment publications, internet culture magazines and creative studios.

All content here is fictional demo material. VOLIX (volix.co.id) inspired the *content variety* —
the identity, palette, layout system and code are original BUZZROOM work.


## Reusing this core for client projects

The platform is deliberately client-agnostic: branding tokens live in `globals.css` +
`settings.brand`, the homepage composition is database-driven (`HomepageConfiguration`), and all
copy (site name, tagline, socials, SEO defaults) is editable in the Studio. A new client site = new
database + settings + categories + theme adjustments, no code forks.
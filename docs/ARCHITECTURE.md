# BUZZROOM — Architecture

## High-level layout

```
┌────────────────────────────────────────────────────────────┐
│                     Public website (SSR/ISR)               │
│  /  /buzz-now  /category/[slug]  /article/[slug]           │
│  /microblog[/slug]  /playground  /quiz/[slug]              │
│  /events[/slug]  /watch[/slug]  /search  /author/[slug]    │
│  /tag/[slug]  legal pages  rss/sitemap                     │
├────────────────────────────────────────────────────────────┤
│                  BUZZROOM STUDIO (/admin)                  │
│  login · dashboard · articles · editor · media             │
│  quick reads · playground · events · videos                │
│  homepage config · taxonomy · newsletter · inbox           │
│  users · settings · audit                                  │
├────────────────────────────────────────────────────────────┤
│                    Shared server layer                     │
│  Server Actions (mutations) · Route Handlers (uploads,     │
│  feed, quiz attempts, search, public forms, cron, media)   │
├────────────────────────────────────────────────────────────┤
│  Prisma ORM → PostgreSQL · Storage adapter · Mail adapter  │
│  Quiz engine (shared client/server) · Scheduler · Audit    │
└────────────────────────────────────────────────────────────┘
```

## Directory map

```
src/
├─ app/
│  ├─ (public)/              # public site (header/footer layout)
│  │  ├─ page.tsx            # homepage (ISR 60s)
│  │  ├─ article/[slug]/     # reading experience + JSON-LD
│  │  ├─ category/[slug]/    # category pages + pagination
│  │  ├─ search/ tag/ authors/
│  │  └─ static pages
│  ├─ admin/
│  │  ├─ login|forgot-password|reset-password/
│  │  └─ (dashboard)/        # protected shell → all CMS screens
│  ├─ api/
│  │  ├─ auth/…              # Auth.js + password reset endpoints
│  │  ├─ admin/media/…       # upload (validated), list, CSV export
│  │  ├─ media/[id]/         # public media streaming (immutable cache)
│  │  ├─ feed/               # homepage load-more feed
│  │  ├─ quizzes/[slug]/attempt/ # quiz attempt recording (server-verified)
│  │  ├─ newsletter|contact/ # public forms (rate limited)
│  │  ├─ articles/[id]/view/ # engagement counter
│  │  └─ cron/publish-scheduled/
│  ├─ rss.xml/ sitemap.ts robots.ts
│  └─ instrumentation.ts     # starts the scheduler in the Node server
├─ components/
│  ├─ public/                # header, ticker, cards, forms, theme
│  └─ admin/                 # shell, ui kit, editor, media picker, managers
├─ lib/
│  ├─ auth.ts / auth.config.ts / session.ts   # Auth.js + RBAC helpers
│  ├─ permissions.ts         # permission catalogue + role maps (code-first)
│  ├─ article-access.ts      # per-article workflow authorization
│  ├─ actions/               # server actions: articles, taxonomy, media, experiences, admin
│  ├─ quiz.ts                # shared quiz scoring (client player + server verification)
│  ├─ queries.ts             # all public-site data access
│  ├─ settings.ts            # DB-backed settings + homepage config
│  ├─ storage.ts             # storage adapter + file validation + dimensions
│  ├─ mail.ts                # SMTP adapter (honest no-provider mode)
│  ├─ scheduler.ts           # server-side scheduled publishing
│  ├─ http.ts                # origin checks, rate limits, API guards
│  ├─ audit.ts / rate-limit.ts / validation.ts / constants.ts
└─ middleware.ts             # route protection at the edge
```

## Rendering & caching strategy

- **Public pages** use ISR (`revalidate = 60`) where data is DB-driven; publishing,
  unpublishing, editing and homepage changes call `revalidatePath('/', 'layout')` so the
  public site reflects CMS edits within seconds.
- **Article pages** are dynamic for accurate view counting and safe unpublish behavior.
- **Admin pages** are fully dynamic (`force-dynamic` where needed) and never cached.
- Media files stream through `/api/media/[id]` with immutable cache headers + ETag.

## Data flow rules

1. **All mutations go through server actions or guarded route handlers.**
2. Every action: authenticate (`requirePermission`) → validate (zod) → authorize
   (`hasPermission` + `article-access` rules) → mutate (Prisma, transaction where needed)
   → audit log → revalidate affected paths.
3. The public site only ever reads through `lib/queries.ts`, whose base filter
   (`publishedWhere()`) guarantees `status = PUBLISHED AND publishedAt <= now AND deletedAt IS NULL`
   — unpublished content can never leak.

## Scheduled publishing (server-side)

`instrumentation.ts` starts an in-process worker (60s interval) that promotes
`SCHEDULED` articles whose time has arrived, sets `publishedAt`, and revalidates the site.
It runs inside the Node server — **no browser or open tab required**. For serverless
hosts, `GET /api/cron/publish-scheduled` (Bearer `CRON_SECRET`) performs the same job.

## Storage adapter

`lib/storage.ts` defines a driver interface with a local-disk implementation
(`MEDIA_STORAGE_DIR`, default `./storage/uploads`, outside the web root). Files are only
reachable through the media route, so access rules and cache policy stay server-side.
S3/R2 drivers can be added by implementing the same three methods.

## Extensibility for client projects

- Brand tokens: `globals.css` (`@theme inline`) — colors, fonts.
- Homepage composition: DB (`HomepageConfiguration`) managed from `/admin/homepage`.
- Copy/identity: DB (`SiteSetting`) managed from `/admin/settings`.
- Categories, tags, authors: all DB-driven with per-category accent colors.

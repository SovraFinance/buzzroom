# BUZZROOM — Database

PostgreSQL + Prisma ORM. Schema source: `prisma/schema.prisma`.
Migration history: `prisma/migrations/`. Seed: `prisma/seed-media.ts` (`npm run seed`).

## Entity relationships

```
User 1─0..1 Author          (CMS account ↔ public profile)
User 1─* Article            (created/updated by)
Role ─ * Permission          (DB mirror of the code catalogue)
Category 1─* Article
Author   1─* Article
Article *─* Tag             (via ArticleTag)
Article 1─* ArticleRevision (every save snapshots title/content/excerpt/status)
MediaAsset 1─0..* Article   (cover, social image, category image, avatar)
MediaFolder 1─* MediaAsset  (library organization)
HomepageConfiguration       (singleton row "default")
NewsletterSubscriber, ContactSubmission, AuditLog, SiteSetting, PasswordResetToken
```

## Models (summary)

| Model | Purpose | Notes |
| --- | --- | --- |
| `User` | CMS accounts | role enum, bcrypt hash, lockout counters, one optional Author profile |
| `Role` / `Permission` | RBAC metadata | mirrors `lib/permissions.ts` catalogue |
| `Article` | core content | slug (unique), status enum, flags, SEO, cover, counters, soft delete |
| `ArticleRevision` | history | snapshot on create + every update |
| `Category` | sections | color, order, homepage toggle, SEO, soft delete; articles, microblogs, videos |
| `Tag` / `ArticleTag` | topics | composite PK on the join table |
| `Author` | public profiles | slug, bio, avatar, socials, soft delete; articles + microblogs |
| `MediaAsset` / `MediaFolder` | media library | kind, mime, size, dimensions, storageKey, soft delete |
| `Microblog` / `MicroblogSlide` | Quick Reads | ordered slides (title, body, image), publish workflow |
| `Quiz` / `QuizQuestion` / `QuizAnswer` / `QuizResult` / `QuizAttempt` | Playground | personality (answer→result tally) and knowledge (correct + minScore thresholds) engines; server-verified attempt records |
| `Event` | What's On | kind enum, venue/location, startsAt/endsAt, ticket URL |
| `Video` | Watch This | YouTube id or external social link, thumbnail, category |
| `HomepageConfiguration` | homepage JSON | validated by zod (`homepageConfigSchema`), incl. experience picks |
| `NewsletterSubscriber` | audience | unique email, status, unsubscribe tracking |
| `ContactSubmission` | inbox | status flow NEW→READ→REPLIED→ARCHIVED |
| `AuditLog` | traceability | action, entity, metadata, user, IP |
| `SiteSetting` | key/value settings | `settings.general`, `.brand`, `.seo`, `.editorial` |
| `PasswordResetToken` | secure resets | sha-256 token hash, expiry, single use |

## Indexes & constraints (highlights)

- `Article.slug` unique (case-normalized slugs, collision-checked server-side)
- `Article (status, publishedAt DESC)` — the public feed query
- `Article (categoryId, status)` / `(authorId, status)` / `(isFeatured, status)` / `(isBreaking, status)`
- `Article.viewCount` — Popular This Week
- `ArticleTag` composite PK + reverse index
- `MediaAsset.storageKey` unique — one physical file per record
- Unique: `User.email`, `Category.slug`, `Tag.slug/name`, `Author.email/slug`, `NewsletterSubscriber.email`
- Soft deletes (`deletedAt`) on Article / Category / Author / MediaAsset — public queries always filter

## Safe deletion policies

- **Categories** can't be deleted while they still have articles (server-enforced).
- **Authors** can't be deleted while they still have articles.
- **Media** can't be deleted while referenced as cover/social/category image/avatar;
  the physical file is removed only after the reference check.
- **Tags** delete cleanly (join rows cascade).
- **Articles** soft-delete: the public page 404s immediately, history remains.

## Transaction-safe operations

- `updateArticle` runs the update + revision snapshot in a single transaction.
- Scheduler publishes use guarded updates (status re-check on the row).
- Newsletter subscription handles duplicates via explicit read-then-upsert logic.

## Migrations

```bash
npx prisma migrate dev --name <change>   # during development
npx prisma migrate deploy                # in CI/production
```

## Seeding

`npm run seed` (uses `tsx`):

1. Wipes content tables (idempotent reseed).
2. Creates the Permission + Role mirror of `lib/permissions.ts`.
3. Creates 6 demo users (one per role) with bcrypt-hashed passwords.
4. Copies `storage/seed/{articles,avatars,experience}` images into the uploads dir and registers `MediaAsset`s.
5. 7 categories with brand accent colors, 6 authors, 28 tags.
6. **30 realistic fictional articles** (rich Tiptap HTML), **5 microblogs** with ordered slides,
   **3 fully playable quizzes** (2 personality + 1 knowledge with scored results),
   **5 events** (with venues and ticket links), **8 videos** (YouTube embeds + social links).
7. Workflow demos (scheduled / draft / pending-review), homepage configuration, settings, audience samples.

All seeded content is fictional sample material, labeled as such on the public site.

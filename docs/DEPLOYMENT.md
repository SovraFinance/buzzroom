# BUZZROOM — Deployment

Target: any Node.js hosting platform (VPS, Railway, Render, Fly.io, Docker, AWS/Azure VM,
Vercel with platform cron). Build on Node 20+.

## 1. Environment

Create `.env` from `.env.example` and set:

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/buzzroom"
AUTH_SECRET="<openssl rand -base64 32>"
NEXT_PUBLIC_SITE_URL="https://yourdomain.com"
CRON_SECRET="<random string>"
MEDIA_STORAGE_DRIVER="local"
MEDIA_STORAGE_DIR="/var/lib/buzzroom/uploads"   # persistent volume!
SMTP_HOST="smtp.yourprovider.com"               # optional but recommended
SMTP_PORT="587"
SMTP_USER="…"
SMTP_PASSWORD="…"
EMAIL_FROM="BUZZROOM <no-reply@yourdomain.com>"
CONTACT_NOTIFY_EMAIL="editors@yourdomain.com"
```

## 2. Build & run

```bash
npm ci
npx prisma migrate deploy
npm run build
npm run start            # serves on $PORT (default 3000)
```

> ⚠️ **Never run `next dev` and `next build` / `next start` in the same project directory at the
> same time** — they share the `.next` folder and concurrent writes corrupt the build
> (symptom: `TypeError: a[d] is not a function` from webpack-runtime on some routes).
> Stop the dev server before building, and restart it afterwards.

Run behind a reverse proxy (nginx/Caddy) for TLS. Example nginx:

```nginx
server {
  server_name yourdomain.com;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
  client_max_body_size 32m;   # media uploads (25 MB + headroom)
}
```

## 3. Storage setup (important)

The default `local` driver writes to `MEDIA_STORAGE_DIR` — mount a **persistent volume**
there. Never point it at a temp directory. Files are streamed through `/api/media/[id]`,
so for multi-node deployments either:

- use a shared filesystem volume, or
- implement the `StorageDriver` interface in `src/lib/storage.ts` with S3/R2
  (three methods: `put`, `get`, `delete`) and set `MEDIA_STORAGE_DRIVER=s3`.

On serverless platforms (Vercel), the filesystem is ephemeral — use the object-storage
driver or host the app on a Node server.

## 4. Scheduled publishing

- **Single node (default):** nothing to do — the in-process scheduler runs every 60s inside
  `next start` (started from `instrumentation.ts`).
- **Serverless / multi-node:** disable reliance on the in-process worker and hit the endpoint
  every minute, e.g. Vercel Cron:

```json
{ "crons": [{ "path": "/api/cron/publish-scheduled", "schedule": "* * * * *" }] }
```

The endpoint requires `Authorization: Bearer $CRON_SECRET`.

## 5. First-run checklist

1. Migrate + (optionally) seed demo content.
2. Log in as Super Admin and **change every demo password** (Users → edit).
3. Settings → General/Brand/SEO: set the real domain, tagline and socials.
4. Homepage → configure hero/breaking/trending selections.
5. Verify `https://yourdomain.com/sitemap.xml`, `/rss.xml`, `/robots.txt`.
6. Set `Settings → SEO → index site` on when ready for search engines.

## 6. Backups

- **Database:** nightly `pg_dump buzzroom | gzip > buzzroom-$(date +%F).sql.gz`
  (or managed-provider snapshots). Test restores quarterly.
- **Media:** back up the `MEDIA_STORAGE_DIR` volume (or the object-storage bucket).
- **Secrets:** keep `.env` in a secret manager; never in the repo.

## 7. Health & monitoring

- `GET /` returns 200 when the app and DB are reachable.
- `GET /api/cron/publish-scheduled` (with secret) returns scheduler run statistics — useful
  for uptime checks of the publishing pipeline.
- Audit log (`/admin/audit`) is the operational activity trail.

## 8. Performance notes

- Public pages use ISR (60s) with on-publish revalidation; first byte is fast after warmup.
- Article reading pages are server-rendered; images are optimized by `next/image`.
- Add a CDN in front of `/api/media/*` for high-traffic media (immutable cache headers).

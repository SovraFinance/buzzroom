# BUZZROOM — CMS Guide (for editorial teams)

Everything in this guide happens in the browser at `/admin`. No coding required.

## 1. Logging in

1. Go to `/admin/login` and sign in with your editorial account.
2. After 5 failed attempts an account locks for 15 minutes (security feature).
3. Forgot password? Use the link on the login page — if the email provider is configured
   you'll receive a reset link; otherwise an administrator can set a new password for you
   under **Users**.

## 2. The dashboard

The homepage of the CMS shows live numbers from the database: total / published / draft /
pending review / scheduled articles, authors, newsletter subscribers, recent publishing
activity, top-performing articles, and the scheduled publishing queue.

## 3. Writing an article

1. **Articles → New article.**
2. Type the **headline** and optional **subtitle**.
3. Write in the editor. Available formatting: H2/H3/H4, bold, italic, underline,
   strikethrough, bullet & numbered lists, quotes, dividers, links, inline images (from the
   media library), YouTube embeds, and text alignment. Undo/redo included.
4. Right sidebar, top to bottom:
   - **Workflow** — submit for review, approve, publish, schedule, unpublish, archive
     (buttons appear based on your role and the article's current state).
   - **Meta** — slug (auto-generated, editable, duplicate-checked), category, author, tags, excerpt.
   - **Cover image** — pick from the media library + caption.
   - **Editorial flags** — featured / breaking.
   - **SEO** — meta title, description, social sharing image.
5. **Saving** — the editor autosaves ~2.5s after you stop typing, or press **Save**.
   Word count and reading time update live. Preview renders the story exactly as the public
   site will. You'll be warned before leaving with unsaved changes.

## 4. The editorial workflow

```
DRAFT ──submit──▶ PENDING REVIEW ──approve──▶ APPROVED ──publish──▶ PUBLISHED
   ▲                        │                      │                    │
   └───── request revisions ┘        schedule ─────┘      unpublish ──────┘
                                                                     ▼
                                                                 ARCHIVED
```

- **Authors** write, save drafts and submit for review.
- **Editors/Admins** review: approve, or send back with a note (the note appears at the top
  of the author's editor and the article returns to draft).
- **Publishing** is instant, or **scheduled** — scheduled articles go live automatically via
  the server-side worker. No browser needs to stay open.
- **Unpublish** returns a live article to draft; it disappears from the public site immediately.
- **Archive** retires content without deleting it.
- **Delete** (Admins+) soft-deletes; the public page 404s immediately.

## 5. Media library

- Drag & drop or browse to upload; multiple files at once; JPG/PNG/WebP/GIF and MP4 up to 25 MB.
- Files are validated server-side (declared type ↔ extension ↔ actual bytes).
- Organize with folders; filter by images/videos; search by name or alt text.
- Click an asset to edit **alt text** (important for accessibility & SEO), caption, folder,
  copy its public URL, or delete it (blocked while still referenced by content).

## 6. Categories, tags, authors

- **Categories** — the publication's sections. Name, slug, description, **accent color**
  (drives the public design), display order, homepage visibility, category image, SEO.
- **Tags** — topic labels; free CRUD, shown on article pages and `/tag/[slug]`.
- **Authors** — public profiles: name, slug, bio, email, position, avatar, social links.
  Author pages (`/authors/[slug]`) list all published stories.

## 6. Microblogs, Playground, Events, Videos

- **Quick Reads** — microblog editor: title, cover, description, category/author and ordered
  **slides** (title, body, image). Add, remove and reorder slides; publish/unpublish; the public
  page renders a swipeable slide viewer.
- **Playground** — quiz builder: pick **Personality** (each answer maps to a result key; the tally
  wins) or **Knowledge** (mark correct answers; results keyed by minimum score). Add up to 15
  questions and 8 results with images; publish/unpublish. Player answers are re-verified and
  recorded server-side (`QuizAttempt`), powering the "plays" counters.
- **What's On** — events with type (concert/festival/movie/cultural), start & end times, venue,
  location and an external ticket URL. Publish or unpublish; upcoming events surface on the
  homepage rail and `/events`.
- **Watch This** — videos with a YouTube URL (embeds on `/watch/[slug]`) **or** an external
  TikTok/Instagram link, thumbnail from the media library, category and featured flag.

## 8. Homepage configuration

`/admin/homepage` gives editors direct control of the public homepage:

- **Hero** — the main featured story + up to 3 secondary stories.
- **Breaking ticker** — pinned stories in the top banner.
- **Trending ticker** — ordered list of trending links (falls back to engagement data).
- **Popular this week** — optional curation over the automatic top-5 by views.
- **Category sections** — pick and order the homepage category blocks.
- **Quick Reads carousel** — pick and order microblogs.
- **Playground picks** — quizzes shown on the homepage.
- **What's On picks** — events shown on the homepage rail.
- **Watch This picks** — videos shown on the homepage rail.
- **Feed size**.

Save → the public homepage updates within seconds (revalidation). Empty selections always
fall back to sensible automatic behavior (latest featured / most viewed), so the homepage is
never broken by a misconfiguration.

## 8. Newsletter & inbox

- **Newsletter** — subscriber list with statuses, add/remove, search, and CSV export.
  The public subscribe form validates, handles duplicates gracefully, and supports
  unsubscribe links (`/newsletter/unsubscribe?token=…`).
- **Inbox** — contact form messages with a NEW → READ → REPLIED → ARCHIVED flow, mailto
  reply shortcuts, and deletion.

## 9. Users & roles (Super Admin)

Six roles — **Super Admin, Admin, Editor, Author, Contributor, Media Manager** — with a
fixed permission catalogue (`/admin/users` shows exactly what each role can do):

| Capability | Super | Admin | Editor | Author | Contributor | Media |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Write own articles / submit | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Edit anyone's articles | ✅ | ✅ | ✅ | — | — | — |
| Review / approve | ✅ | ✅ | ✅ | — | — | — |
| Publish / unpublish / schedule | ✅ | ✅ | ✅ | — | — | — |
| Archive / delete articles | ✅ | ✅ | archive | — | — | — |
| Categories / tags / authors | ✅ | ✅ | — | — | — | — |
| Media upload / manage | ✅ | ✅ | ✅ | upload | — | ✅ |
| Homepage configuration | ✅ | ✅ | ✅ | — | — | — |
| Newsletter / inbox | ✅ | ✅ | — | — | — | — |
| Users / settings / audit | ✅ | audit | — | — | — | — |

Every sensitive operation re-checks permissions **server-side** — the UI hiding buttons is
a courtesy, not the security boundary.

## 10. Settings (Super Admin)

- **General** — site name, tagline, description, URL, contact details.
- **Brand** — social links, default theme.
- **SEO** — default title/description, social image, search-engine indexing on/off.
- **Editorial** — default author, articles per page, public reading time / view counts.

If email delivery is not configured, the Settings and Newsletter screens say so explicitly —
the platform never pretends an email was sent.

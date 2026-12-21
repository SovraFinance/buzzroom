/* eslint-disable no-console */
/**
 * BUZZROOM content verification (spec 11).
 * Asserts content counts, category coverage, image integrity and social URL
 * validity. Run with: npm run verify
 */
import { PrismaClient } from "@prisma/client";
import { deriveSocialMeta } from "../src/lib/social";

const prisma = new PrismaClient();

let failures = 0;
function check(label: string, ok: boolean, detail?: string) {
  const mark = ok ? "✔" : "✗";
  console.log(`${mark} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function main() {
  console.log("BUZZROOM content verification\n=============================");

  const [articles, categories, authors, microblogs, quizzes, events, videos, social, mediaAssets] = await Promise.all([
    prisma.article.findMany({ where: { status: "PUBLISHED", deletedAt: null }, include: { category: true, author: true, coverMedia: true, tags: { include: { tag: true } } } }),
    prisma.category.findMany({ where: { deletedAt: null, isActive: true } }),
    prisma.author.findMany({ where: { deletedAt: null, isActive: true } }),
    prisma.microblog.findMany({ where: { status: "PUBLISHED", deletedAt: null }, include: { slides: true, cover: true, author: true } }),
    prisma.quiz.findMany({ where: { status: "PUBLISHED", deletedAt: null }, include: { questions: { include: { answers: true } }, results: true, cover: true } }),
    prisma.event.findMany({ where: { status: "PUBLISHED", deletedAt: null }, include: { cover: true } }),
    prisma.video.findMany({ where: { status: "PUBLISHED", deletedAt: null }, include: { thumbnail: true } }),
    prisma.socialPost.findMany({ where: { status: "PUBLISHED", deletedAt: null } }),
    prisma.mediaAsset.findMany({ where: { deletedAt: null } }),
  ]);

  // 1. Article counts
  check(`At least 50 published articles`, articles.length >= 50, `${articles.length} found`);
  const byCat = new Map<string, number>();
  for (const a of articles) byCat.set(a.category.slug, (byCat.get(a.category.slug) ?? 0) + 1);
  const targets: Array<[string, number]> = [
    ["news", 10], ["entertainment", 10], ["tech", 8], ["lifestyle", 7],
    ["business", 5], ["culture", 5], ["sports", 5],
  ];
  for (const [slug, min] of targets) {
    check(`Category "${slug}" has ≥${min} articles`, (byCat.get(slug) ?? 0) >= min, `${byCat.get(slug) ?? 0} found`);
  }
  check("All categories contain articles", categories.every((c) => (byCat.get(c.slug) ?? 0) > 0));

  // 2. Article completeness
  const incomplete = articles.filter((a) => !a.title || !a.subtitle || !a.excerpt || !a.content || a.content.length < 800 || !a.author || !a.category || !a.publishedAt || a.readingTime < 1);
  check("All articles have complete editorial data (subtitle, excerpt, 800+ chars of content, author, category, date)", incomplete.length === 0, incomplete.length ? `incomplete: ${incomplete.map((a) => a.slug).slice(0, 3).join(", ")}` : undefined);
  const missingSeo = articles.filter((a) => !a.seoTitle || !a.seoDescription);
  check("All articles have SEO title + description", missingSeo.length === 0);
  const noCover = articles.filter((a) => !a.coverMedia);
  check("All articles have a cover image", noCover.length === 0);

  // 3. Authors
  check("At least 8 authors", authors.length >= 8, `${authors.length} found`);
  const authorsWithoutArticles = authors.filter((a) => !articles.some((art) => art.authorId === a.id));
  check("Every author has assigned articles", authorsWithoutArticles.length === 0);
  const authorsWithoutAvatar = authors.filter((a) => !a.avatarMediaId);
  check("Every author has a profile photo", authorsWithoutAvatar.length === 0);

  // 4. Media integrity
  const missingMedia = articles.filter((a) => a.coverMediaId && !mediaAssets.some((m) => m.id === a.coverMediaId));
  check("All article cover images resolve to media assets", missingMedia.length === 0);
  const noAlt = mediaAssets.filter((m) => !m.alt);
  check("All media assets have alt text", noAlt.length === 0, noAlt.length ? `${noAlt.length} missing` : undefined);

  // 5. Microblogs
  check(`At least 12 microblogs`, microblogs.length >= 12, `${microblogs.length} found`);
  check("All microblogs have covers, authors and slides", microblogs.every((m) => m.cover && m.author && m.slides.length > 0));

  // 6. Quizzes
  check(`At least 8 quizzes`, quizzes.length >= 8, `${quizzes.length} found`);
  check("All quizzes have 5–10 questions with ≥2 answers", quizzes.every((q) => q.questions.length >= 5 && q.questions.length <= 10 && q.questions.every((qq) => qq.answers.length >= 2)));
  check("All quizzes have results configured", quizzes.every((q) => q.results.length >= 1));
  const knowledgeQuizzes = quizzes.filter((q) => q.kind === "KNOWLEDGE");
  check("Knowledge quizzes have correct answers marked", knowledgeQuizzes.every((q) => q.questions.every((qq) => qq.answers.some((a) => a.isCorrect))));

  // 7. Events
  check(`At least 10 events`, events.length >= 10, `${events.length} found`);
  check("All events have venue, location and cover", events.every((e) => e.venue && e.location && e.cover));

  // 8. Videos
  check(`At least 10 videos`, videos.length >= 10, `${videos.length} found`);
  check("All videos have thumbnails", videos.every((v) => v.thumbnail));

  // 9. Social content
  const yt = social.filter((s) => s.platform === "YOUTUBE");
  const tt = social.filter((s) => s.platform === "TIKTOK");
  const ig = social.filter((s) => s.platform === "INSTAGRAM");
  check("Exactly 5 YouTube entries", yt.length === 5, `${yt.length}`);
  check("Exactly 5 TikTok entries", tt.length === 5, `${tt.length}`);
  check("Exactly 5 Instagram entries", ig.length === 5, `${ig.length}`);
  check("Exactly 15 social entries total", social.length === 15, `${social.length}`);
  const badEmbeds = social.filter((s) => !s.embedUrl);
  check("All social entries have derived embed URLs", badEmbeds.length === 0);
  const badMeta = social.filter((s) => !deriveSocialMeta({ platform: s.platform, contentUrl: s.contentUrl }).valid);
  check("All social URLs pass platform validation", badMeta.length === 0);
  const badDomains = social.filter((s) => {
    try {
      const host = new URL(s.contentUrl).hostname;
      if (s.platform === "YOUTUBE") return !(host.includes("youtube.com") || host.includes("youtu.be"));
      if (s.platform === "TIKTOK") return !host.endsWith("tiktok.com");
      if (s.platform === "INSTAGRAM") return !host.endsWith("instagram.com");
      return true;
    } catch {
      return true;
    }
  });
  check("All social URLs belong to official platform domains", badDomains.length === 0);
  check("All social entries have titles, creators and handles", social.every((s) => s.title && s.creatorName && s.creatorHandle && s.profileUrl));

  // 10. Homepage configuration
  const config = await prisma.homepageConfiguration.findUnique({ where: { id: "default" } });
  check("Homepage configuration exists", Boolean(config));

  console.log("\n=============================");
  if (failures > 0) {
    console.error(`✗ ${failures} verification check(s) FAILED`);
    process.exit(1);
  }
  console.log(`✔ All verification checks passed — verified content counts:
  Articles: ${articles.length} | Categories: ${categories.length} | Authors: ${authors.length}
  Microblogs: ${microblogs.length} | Quizzes: ${quizzes.length} | Events: ${events.length}
  Videos: ${videos.length} | Social: YouTube ${yt.length} · TikTok ${tt.length} · Instagram ${ig.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

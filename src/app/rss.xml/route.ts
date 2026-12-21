import { prisma } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import { publishedWhere } from "@/lib/queries";
import { htmlToPlainText, truncate, siteUrl } from "@/lib/utils";

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const settings = await getSiteSettings();
  const base = settings.siteUrl || siteUrl("/");
  const articles = await prisma.article.findMany({
    where: publishedWhere(),
    include: { author: true, category: true },
    orderBy: { publishedAt: "desc" },
    take: 40,
  });

  const items = articles
    .map((a) => {
      const url = `${base}/article/${a.slug}`;
      const description = a.excerpt ?? truncate(htmlToPlainText(a.content), 300);
      return `    <item>
      <title>${xmlEscape(a.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${xmlEscape(description)}</description>
      <category>${xmlEscape(a.category.name)}</category>
      <dc:creator>${xmlEscape(a.author.name)}</dc:creator>
      <pubDate>${(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(settings.siteName)} — ${xmlEscape(settings.tagline)}</title>
    <link>${base}</link>
    <description>${xmlEscape(settings.description)}</description>
    <language>en</language>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}

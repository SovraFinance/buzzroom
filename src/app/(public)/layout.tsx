import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { NavProgress } from "@/components/public/nav-progress";
import { getPublicCategories, publishedWhere } from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { Suspense } from "react";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings, breaking] = await Promise.all([
    getPublicCategories(),
    getSiteSettings(),
    prisma.article.findMany({
      where: { ...publishedWhere(), isBreaking: true },
      orderBy: { publishedAt: "desc" },
      take: 4,
      select: { title: true, slug: true },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <SiteHeader
        siteName={settings.siteName}
        categories={categories.map((c) => ({ name: c.name, slug: c.slug, color: c.color }))}
        breaking={breaking}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter
        categories={categories}
        socials={settings.socials}
        siteName={settings.siteName}
        tagline={settings.tagline}
      />
    </div>
  );
}

import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings";
import { SettingsForms } from "@/components/admin/settings-forms";
import { SectionTitle, Card } from "@/components/admin/ui";
import { isMailConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requirePermission("settings:manage");
  const [settings, authors] = await Promise.all([
    getSiteSettings(),
    prisma.author.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <SectionTitle title="Site settings" subtitle="Branding, SEO and editorial defaults — all persisted in the database." />
      {!isMailConfigured() && (
        <Card className="mb-6 border-amber-500/40 bg-amber-500/5">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
            <strong>Email delivery is not configured.</strong> Newsletter welcome emails, contact notifications and password
            reset emails are skipped and reported honestly. Set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD in the
            environment to enable delivery.
          </p>
        </Card>
      )}
      <SettingsForms
        bundle={{
          general: {
            siteName: settings.siteName,
            tagline: settings.tagline,
            description: settings.description,
            siteUrl: settings.siteUrl,
            contactEmail: settings.contactEmail,
            contactPhone: settings.contactPhone,
            address: settings.address,
          },
          brand: {
            twitter: settings.socials.twitter,
            instagram: settings.socials.instagram,
            tiktok: settings.socials.tiktok,
            youtube: settings.socials.youtube,
            linkedin: settings.socials.linkedin,
            defaultTheme: settings.defaultTheme,
          },
          seo: {
            defaultTitle: settings.seoDefaultTitle,
            defaultDescription: settings.seoDefaultDescription,
            socialImageMediaId: settings.seoSocialImageMediaId,
            indexSite: settings.indexSite,
          },
          editorial: {
            defaultAuthorId: settings.defaultAuthorId,
            articlesPerPage: settings.articlesPerPage,
            showReadingTime: settings.showReadingTime,
            showViewCounts: settings.showViewCounts,
          },
        }}
        authors={authors}
      />
    </>
  );
}

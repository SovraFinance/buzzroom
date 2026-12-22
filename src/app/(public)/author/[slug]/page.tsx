import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getAuthorBySlug, listPublishedArticles } from "@/lib/queries";
import { GridCard } from "@/components/public/article-card";
import { XIcon, InstagramIcon, YouTubeIcon, TikTokIcon, LinkedInIcon } from "@/components/public/social-icons";
import { Globe } from "lucide-react";

export const revalidate = 60;

// ISR: known author pages prerender at build; new ones render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.author.findMany({ where: { isActive: true, deletedAt: null }, select: { slug: true } });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) return { title: "Author not found" };
  return {
    title: author.name,
    description: author.bio ?? `Stories by ${author.name} on BUZZROOM.`,
    alternates: { canonical: `/author/${author.slug}` },
    openGraph: { title: `${author.name} · BUZZROOM`, description: author.bio ?? undefined },
  };
}

const SOCIAL_ICONS: Record<string, (p: { className?: string }) => React.ReactNode> = {
  twitter: XIcon,
  instagram: InstagramIcon,
  youtube: YouTubeIcon,
  linkedin: LinkedInIcon,
  tiktok: TikTokIcon,
};

function SocialIcon({ name }: { name: string }) {
  const Icon = SOCIAL_ICONS[name];
  if (Icon) return <Icon className="h-4 w-4" />;
  return <Globe className="h-4 w-4" />;
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) notFound();

  const { items, total } = await listPublishedArticles({ authorId: author.id, perPage: 15 });
  const socials = (author.socials ?? {}) as Record<string, string>;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-accent">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href="/authors" className="hover:text-accent">Authors</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="text-fg">{author.name}</span>
        </nav>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-3xl bg-surface-2">
            {author.avatarMediaId ? (
              <Image src={`/api/media/${author.avatarMediaId}`} alt={author.name} fill sizes="112px" className="object-cover" />
            ) : (
              <div className="grid h-full place-items-center font-heavy text-4xl text-accent">{author.name.slice(0, 1)}</div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="font-heavy text-4xl tracking-tight sm:text-5xl">{author.name}</h1>
            {author.position && (
              <p className="mt-2 inline-flex rounded-full bg-acid px-3 py-1 text-xs font-bold uppercase tracking-wider text-night">
                {author.position}
              </p>
            )}
            {author.bio && <p className="mt-4 max-w-2xl text-muted">{author.bio}</p>}
            <p className="mt-3 text-sm text-muted">{total} published {total === 1 ? "story" : "stories"}</p>
            {Object.keys(socials).length > 0 && (
              <div className="mt-4 flex gap-2">
                {Object.entries(socials)
                  .filter(([, href]) => href)
                  .map(([key, href]) => {
                    return (
                      <a
                        key={key}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={key}
                        className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-accent hover:text-accent"
                      >
                        <SocialIcon name={key} />
                      </a>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-16 text-center">
          <h2 className="font-heavy text-2xl">No published stories yet</h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <GridCard key={a.id} article={a} />
          ))}
        </div>
      )}
    </div>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { VideoCardView } from "@/components/public/video-card";
import { getVideoBySlug, listVideos, type VideoCard } from "@/lib/queries";
import { ShareButtons } from "@/components/public/share-buttons";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

// ISR: published videos prerender at build; new ones render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.video.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
    select: { slug: true },
  });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) return { title: "Video not found" };
  return {
    title: video.title,
    description: video.description?.slice(0, 200) ?? undefined,
    alternates: { canonical: `/watch/${video.slug}` },
    openGraph: {
      title: video.title,
      description: video.description?.slice(0, 200) ?? undefined,
      type: "video.other",
      images: video.thumbnailMediaId ? [{ url: `/api/media/${video.thumbnailMediaId}` }] : undefined,
    },
    twitter: { card: "summary_large_image", title: video.title },
  };
}

export default async function WatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) notFound();

  const related = (await listVideos(8)).filter((v) => v.id !== video.id).slice(0, 6);
  const social = !video.youtubeId;

  return (
    <article className="pb-20">
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-cobalt">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href="/watch" className="hover:text-cobalt">Watch This</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="inline-block max-w-[55%] truncate align-middle text-fg">{video.title}</span>
        </nav>

        <h1 className="font-heavy text-3xl leading-tight tracking-tight sm:text-4xl">{video.title}</h1>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <p className="text-sm text-muted">
            {video.category && <span className="font-bold text-fg">{video.category.name} · </span>}
            {formatDate(video.publishedAt)}
          </p>
          <ShareButtons title={video.title} path={`/watch/${video.slug}`} />
        </div>

        <div className="mt-8 overflow-hidden rounded-3xl bg-night">
          {social && video.externalUrl ? (
            <a
              href={video.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-video"
            >
              {video.thumbnailMediaId && (
                <Image
                  src={`/api/media/${video.thumbnailMediaId}`}
                  alt={video.title}
                  fill
                  priority
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 grid place-items-center bg-night/30">
                <span className="rounded-full bg-pink px-6 py-3 font-display text-sm font-bold text-night transition-transform group-hover:scale-105">
                  Watch on social ↗
                </span>
              </div>
            </a>
          ) : video.youtubeId ? (
            <div className="aspect-video w-full">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0`}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="grid aspect-video place-items-center text-cream/40">Video unavailable</div>
          )}
        </div>

        {video.description && (
          <p className="mt-8 font-display text-lg leading-relaxed text-muted">{video.description}</p>
        )}
        <p className="mt-6 text-[11px] text-muted">
          Demo video entry — embeds and links are illustrative sample content.
        </p>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6" aria-label="More videos">
          <h2 className="mb-6 font-heavy text-2xl tracking-tight">Keep watching</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((v) => (
              <VideoCardView key={v.id} video={v as VideoCard} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

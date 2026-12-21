import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Play, Video as VideoIcon } from "lucide-react";
import { listVideos, getPublicCategories, type VideoCard } from "@/lib/queries";
import { SectionHeading } from "@/components/public/section-heading";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Watch This",
  description: "BUZZROOM videos, sessions, reels and social content.",
  alternates: { canonical: "/watch" },
};

export default async function WatchPage() {
  const [videos, categories] = await Promise.all([listVideos(24, { featuredFirst: true }), getPublicCategories()]);
  const featured = (videos as VideoCard[])[0];
  const rest = (videos as VideoCard[]).slice(1);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-cobalt px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-white">
          <VideoIcon className="h-3.5 w-3.5" /> Video & reels
        </p>
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">
          Watch <span className="text-cobalt">This</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          Sessions, video essays and social clips from the BUZZROOM desk.
        </p>
      </header>

      {/* Featured video hero */}
      {featured && (
        <ScrollReveal>
          <Link href={`/watch/${featured.slug}`} className="group mb-12 grid overflow-hidden rounded-3xl bg-night text-cream lg:grid-cols-2">
            <div className="relative aspect-video overflow-hidden lg:aspect-auto lg:min-h-[400px]">
              {featured.thumbnailMediaId ? (
                <Image
                  src={`/api/media/${featured.thumbnailMediaId}`}
                  alt={featured.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="grid h-full place-items-center bg-cobalt/30 font-heavy text-3xl">▶</div>
              )}
              <div className="absolute inset-0 grid place-items-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-lime text-night transition-transform group-hover:scale-110">
                  <Play className="h-7 w-7 fill-night" />
                </span>
              </div>
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-tangerine px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                Featured video
              </span>
              <h2 className="mt-4 font-heavy text-3xl leading-tight tracking-tight sm:text-4xl">{featured.title}</h2>
              {featured.description && <p className="mt-4 text-cream/70">{featured.description}</p>}
              <p className="mt-6 text-xs font-bold uppercase tracking-wider text-lime">
                {featured.category?.name ?? "Watch"} · {formatDate(featured.publishedAt)}
              </p>
            </div>
          </Link>
        </ScrollReveal>
      )}

      {/* Category chips */}
      <div className="mb-8 flex flex-wrap gap-2">
        <span className="rounded-full bg-surface-2 px-4 py-1.5 text-sm font-bold text-muted">All</span>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="rounded-full border border-line px-4 py-1.5 text-sm font-bold text-muted transition-colors hover:text-fg"
          >
            {c.name}
          </Link>
        ))}
      </div>

      <SectionHeading kicker="Latest" title="Fresh clips" accent="#4263FF" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((v, i) => (
          <ScrollReveal key={v.id} delay={i * 0.05}>
            <VideoCardView video={v} />
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}

export function VideoCardView({ video }: { video: VideoCard }) {
  const isSocial = !video.youtubeId;
  return (
    <Link href={`/watch/${video.slug}`} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-night">
        {video.thumbnailMediaId ? (
          <Image
            src={`/api/media/${video.thumbnailMediaId}`}
            alt={video.title}
            fill
            sizes="(max-width: 640px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center bg-cobalt/30 font-heavy text-2xl">▶</div>
        )}
        <div className="absolute inset-0 grid place-items-center bg-night/25 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-lime text-night">
            <Play className="h-5 w-5 fill-night" />
          </span>
        </div>
        {!isSocial && (
          <span className="absolute bottom-2 right-2 rounded-md bg-night/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream backdrop-blur">
            YouTube
          </span>
        )}
        {isSocial && (
          <span className="absolute bottom-2 right-2 rounded-md bg-pink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-night">
            Social
          </span>
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 font-display text-[15px] font-bold leading-snug group-hover:text-cobalt">{video.title}</h3>
      <p className="mt-1 text-xs text-muted">
        {video.category?.name ?? "Watch"} · {formatDate(video.publishedAt)}
      </p>
    </Link>
  );
}

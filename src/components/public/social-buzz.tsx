"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Play, X, ExternalLink } from "lucide-react";
import { InstagramIcon, YouTubeIcon, TikTokIcon } from "./social-icons";
import { cn } from "@/lib/utils";

export interface SocialCardData {
  id: string;
  platform: "YOUTUBE" | "TIKTOK" | "INSTAGRAM";
  title: string;
  creatorName: string;
  creatorHandle: string;
  profileUrl: string;
  contentUrl: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  caption: string | null;
  contentType: "VIDEO" | "REEL" | "CAROUSEL" | "IMAGE";
  durationLabel: string | null;
}

const PLATFORM_META = {
  YOUTUBE: { label: "YouTube", color: "#FF0000", icon: YouTubeIcon, cta: "Watch" },
  TIKTOK: { label: "TikTok", color: "#00C2CB", icon: TikTokIcon, cta: "Open TikTok" },
  INSTAGRAM: { label: "Instagram", color: "#E1306C", icon: InstagramIcon, cta: "View post" },
} as const;

// ---------------------------------------------------------------------------
// Player modal
// ---------------------------------------------------------------------------

export function SocialPlayerModal({
  entry,
  onClose,
}: {
  entry: SocialCardData | null;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const meta = entry ? PLATFORM_META[entry.platform] : null;

  return (
    <AnimatePresence>
      {entry && meta && (
        <motion.div
          className="fixed inset-0 z-[90] grid place-items-center p-4"
          initial={reduce ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${meta.label} player: ${entry.title}`}
        >
          <button className="absolute inset-0 bg-overlay backdrop-blur-md" onClick={onClose} aria-label="Close player" />
          <motion.div
            initial={reduce ? undefined : { scale: 0.92, y: 24 }}
            animate={{ scale: 1, y: 0 }}
            exit={reduce ? undefined : { scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className={cn(
              "relative overflow-hidden rounded-3xl border border-line bg-night text-cream shadow-2xl",
              entry.platform === "TIKTOK" || (entry.platform === "INSTAGRAM" && entry.contentType === "REEL")
                ? "w-full max-w-sm"
                : "w-full max-w-4xl",
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: meta.color }}>
                  <meta.icon className="h-4 w-4 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{entry.title}</p>
                  <p className="truncate text-xs text-cream/60">
                    {entry.creatorName} · {entry.creatorHandle}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-white/10" aria-label="Close player">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Embed — unmounts on close, stopping playback.
                YouTube uses the official nocookie embed; TikTok uses the spec's
                fallback path (branded preview card + external link) because
                TikTok's embed iframe is unreliable across browsers. */}
            {entry.platform === "YOUTUBE" && entry.embedUrl ? (
              failed ? (
                <EmbedFallback entry={entry} />
              ) : (
                <div className="aspect-video bg-black">
                  <iframe
                    src={entry.embedUrl}
                    className="h-full w-full"
                    title={`${entry.title} — embedded YouTube player`}
                    allow="encrypted-media; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                    loading="lazy"
                    onError={() => setFailed(true)}
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )
            ) : (
              <EmbedFallback entry={entry} />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <p className="max-w-md text-xs text-cream/50">
                {entry.caption ? entry.caption.slice(0, 140) : `${meta.label} content by ${entry.creatorName}.`}
              </p>
              <a
                href={entry.contentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full px-5 font-display text-sm font-bold text-night transition-transform hover:scale-105"
                style={{ backgroundColor: meta.color }}
              >
                <ExternalLink className="h-4 w-4" /> Open on {meta.label}
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function EmbedFallback({ entry }: { entry: SocialCardData }) {
  const meta = PLATFORM_META[entry.platform];
  return (
    <div className="grid aspect-video place-items-center bg-surface-2 p-8 text-center sm:aspect-[16/9]">
      <div>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full text-white" style={{ backgroundColor: meta.color }}>
          <meta.icon className="h-6 w-6" />
        </span>
        <p className="mt-4 font-display font-bold">Embed not available</p>
        <p className="mt-1 text-sm text-muted">
          {meta.label} restricted playback for this post — open the original instead.
        </p>
        <a
          href={entry.contentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 font-display text-sm font-bold text-night"
        >
          Open on {meta.label} <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function PlatformBadge({ platform, className }: { platform: SocialCardData["platform"]; className?: string }) {
  const meta = PLATFORM_META[platform];
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white", className)}
      style={{ backgroundColor: meta.color }}
    >
      <meta.icon className="h-3 w-3" /> {meta.label}
    </span>
  );
}

export function YouTubeCard({ entry, onPlay }: { entry: SocialCardData; onPlay: (e: SocialCardData) => void }) {
  return (
    <article className="group relative overflow-hidden rounded-3xl bg-night text-cream transition-all hover:-translate-y-1 hover:shadow-xl">
      <button onClick={() => onPlay(entry)} className="relative block aspect-video w-full" aria-label={`Play ${entry.title}`}>
        {entry.thumbnailUrl ? (
          <Image
            src={entry.thumbnailUrl}
            alt={entry.title}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center bg-cobalt/30 font-heavy text-2xl">▶</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,21,42,0.9)] via-transparent to-transparent" />
        {/* Large circular play overlay */}
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-red-600 text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-0.5 h-7 w-7 fill-white" />
          </span>
        </span>
        <PlatformBadge platform="YOUTUBE" className="absolute left-3 top-3" />
        {entry.durationLabel && (
          <span className="absolute bottom-3 right-3 rounded-md bg-night/85 px-2 py-0.5 text-[10px] font-bold text-cream backdrop-blur">
            {entry.durationLabel}
          </span>
        )}
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-night/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cream backdrop-blur">
          <YouTubeIcon className="h-3 w-3 text-red-500" /> Watch now
        </span>
      </button>
      <div className="p-4">
        <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug">{entry.title}</h3>
        <p className="mt-1.5 text-xs text-cream/60">
          {entry.creatorName}
          {entry.creatorHandle && <span className="text-cream/40"> · {entry.creatorHandle}</span>}
        </p>
      </div>
    </article>
  );
}

export function TikTokCard({ entry, onPlay }: { entry: SocialCardData; onPlay: (e: SocialCardData) => void }) {
  return (
    <article className="group relative w-full overflow-hidden rounded-3xl bg-night text-cream transition-all hover:-translate-y-1 hover:shadow-xl">
      <button onClick={() => onPlay(entry)} className="relative block aspect-[9/16] w-full" aria-label={`Play ${entry.title}`}>
        {entry.thumbnailUrl ? (
          <Image
            src={entry.thumbnailUrl}
            alt={entry.title}
            fill
            unoptimized
            sizes="(max-width: 640px) 78vw, 24vw"
            className="object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#1C1B2B] via-[#252438] to-[#10101c]">
            <TikTokIcon className="h-12 w-12 text-white/15" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,21,42,0.95)] via-[rgba(21,21,42,0.15)] to-[rgba(21,21,42,0.4)]" />
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white/15 backdrop-blur transition-transform duration-300 group-hover:scale-110">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-tiktok text-white">
              <Play className="ml-0.5 h-5 w-5 fill-white" />
            </span>
          </span>
        </span>
        <span className="absolute left-3 top-3">
          <PlatformBadge platform="TIKTOK" />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 text-left">
          <p className="truncate font-display text-sm font-bold">{entry.creatorName}</p>
          <p className="truncate text-xs text-cream/70">{entry.creatorHandle}</p>
          {entry.caption && <p className="mt-1.5 line-clamp-2 text-xs text-cream/60">{entry.caption}</p>}
        </div>
      </button>
    </article>
  );
}

export function InstagramCard({ entry }: { entry: SocialCardData }) {
  const isReel = entry.contentType === "REEL";
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-line bg-surface transition-all hover:-translate-y-1 hover:shadow-lg">
      <a href={entry.contentUrl} target="_blank" rel="noopener noreferrer" className="relative block aspect-square" aria-label={`View Instagram post by ${entry.creatorName}`}>
        {entry.thumbnailUrl ? (
          <Image
            src={entry.thumbnailUrl}
            alt={entry.title}
            fill
            unoptimized
            sizes="(max-width: 640px) 45vw, 20vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]">
            <InstagramIcon className="h-10 w-10 text-white/90" />
          </div>
        )}
        <span className="absolute inset-0 grid place-items-center bg-night/25 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-night shadow-lg">
            {isReel ? <Play className="ml-0.5 h-6 w-6 fill-night" /> : <ArrowUpRight className="h-6 w-6" />}
          </span>
        </span>
        <PlatformBadge platform="INSTAGRAM" className="absolute left-3 top-3" />
        <span className="absolute right-3 top-3 rounded-full bg-night/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cream backdrop-blur">
          {entry.contentType}
        </span>
      </a>
      <div className="p-4">
        <a href={entry.profileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-display text-sm font-bold hover:text-pink">
          <InstagramIcon className="h-4 w-4 text-pink" /> {entry.creatorHandle}
        </a>
        {entry.caption && <p className="mt-2 line-clamp-2 text-xs text-muted">{entry.caption}</p>}
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-pink">View post ↗</p>
      </div>
    </article>
  );
}

export { PLATFORM_META };

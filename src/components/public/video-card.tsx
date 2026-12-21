import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import type { VideoCard } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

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
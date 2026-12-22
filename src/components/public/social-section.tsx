"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ScrollReveal } from "./scroll-reveal";
import {
  SocialPlayerModal,
  YouTubeCard,
  TikTokCard,
  InstagramCard,
  type SocialCardData,
} from "./social-buzz";
import { YouTubeIcon, TikTokIcon, InstagramIcon } from "./social-icons";

export interface SocialSectionData {
  youtube: SocialCardData[];
  tiktok: SocialCardData[];
  instagram: SocialCardData[];
}

function SectionHead({
  kicker,
  title,
  color,
  icon: Icon,
  href,
}: {
  kicker: string;
  title: string;
  color: string;
  icon: (p: { className?: string }) => React.ReactNode;
  href: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted">
          <span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ backgroundColor: color }}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          {kicker}
        </p>
        <h2 className="font-heavy text-2xl tracking-tight sm:text-3xl">{title}</h2>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-4 py-2 font-display text-sm font-bold transition-colors hover:border-accent"
        style={{ color }}
      >
        Follow on {title.split("—")[0].trim()}
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>
    </div>
  );
}

export function SocialBuzzSection({ data }: { data: SocialSectionData }) {
  const [playing, setPlaying] = useState<SocialCardData | null>(null);
  const any = data.youtube.length + data.tiktok.length + data.instagram.length > 0;
  if (!any) return null;

  return (
    <section id="social-buzz" className="scroll-mt-24 bg-night py-16 text-cream" aria-label="Social buzz">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-night">
                Social buzz
              </p>
              <h2 className="font-heavy text-[clamp(2rem,5vw,3.4rem)] leading-none tracking-tight">
                Straight from <span className="text-lime">the feed.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm text-cream/60">
              Real posts from the platforms BUZZROOM lives on — play videos without leaving the page,
              or open the originals.
            </p>
          </div>
        </ScrollReveal>

        {/* YOUTUBE */}
        {data.youtube.length > 0 && (
          <div className="mb-14">
            <SectionHead
              kicker="BUZZROOM on YouTube"
              title="YouTube — Watch Now"
              color="#FF0000"
              icon={YouTubeIcon}
              href={data.youtube[0].profileUrl}
            />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.youtube.map((entry, i) => (
                <ScrollReveal key={entry.id} delay={i * 0.06}>
                  <YouTubeCard entry={entry} onPlay={setPlaying} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}

        {/* TIKTOK */}
        {data.tiktok.length > 0 && (
          <div className="mb-14">
            <SectionHead
              kicker="Viral on TikTok"
              title="TikTok — Viral Feed"
              color="#00C2CB"
              icon={TikTokIcon}
              href={data.tiktok[0].profileUrl}
            />
            <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 scroll-slim lg:grid lg:grid-cols-5 lg:overflow-visible">
              {data.tiktok.map((entry, i) => (
                <ScrollReveal key={entry.id} delay={i * 0.06} className="w-[62vw] shrink-0 snap-start sm:w-[38vw] lg:w-auto">
                  <TikTokCard entry={entry} onPlay={setPlaying} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}

        {/* INSTAGRAM */}
        {data.instagram.length > 0 && (
          <div>
            <SectionHead
              kicker="Instagram Drops"
              title="Instagram — Latest Drops"
              color="#E1306C"
              icon={InstagramIcon}
              href={data.instagram[0].profileUrl}
            />
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
              {data.instagram.map((entry, i) => (
                <ScrollReveal key={entry.id} delay={i * 0.06}>
                  <InstagramCard entry={entry} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}

        <p className="mt-10 text-center text-xs text-cream/40">
          Embedded via the official {""}
          YouTube / TikTok / Instagram players. Original posts belong to their creators — demo curation
          for BUZZROOM.
        </p>
      </div>

      <SocialPlayerModal entry={playing} onClose={() => setPlaying(null)} />
    </section>
  );
}

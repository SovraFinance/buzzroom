"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Slide {
  id: string;
  title: string | null;
  body: string;
  mediaId: string | null;
}

export function SlideViewer({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const reduce = useReducedMotion();
  const total = slides.length;
  const slide = slides[index];

  const next = useCallback(() => setIndex((i) => Math.min(total - 1, i + 1)), [total]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  if (!slide) return null;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Progress */}
      <div className="mb-4 flex gap-1.5" aria-hidden>
        {slides.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= index ? "bg-purple" : "bg-line")}
          />
        ))}
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-night text-cream">
        <AnimatePresence mode="wait" custom={drag}>
          <motion.div
            key={index}
            custom={drag}
            initial={reduce ? false : { opacity: 0, x: drag >= 0 ? 80 : -80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: drag >= 0 ? -80 : 80 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) { setDrag(1); next(); }
              else if (info.offset.x > 60) { setDrag(-1); prev(); }
              else setDrag(0);
            }}
            className="min-h-[520px] cursor-grab select-none active:cursor-grabbing"
          >
            {slide.mediaId && (
              <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10]">
                <Image
                  src={`/api/media/${slide.mediaId}`}
                  alt={slide.title ?? ""}
                  fill
                  sizes="(max-width: 768px) 100vw, 672px"
                  className="object-cover"
                  priority={index === 0}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,21,42,0.95)] via-[rgba(21,21,42,0.35)] to-transparent" />
              </div>
            )}
            <div className={cn("p-6 sm:p-8", slide.mediaId && "-mt-16 relative")}>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime">
                {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </p>
              {slide.title && <h2 className="mt-2 font-heavy text-2xl leading-tight sm:text-3xl">{slide.title}</h2>}
              <p className="mt-4 font-display text-lg leading-relaxed text-cream/85">{slide.body}</p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center justify-between border-t border-white/10 px-5 py-4">
          <button
            onClick={prev}
            disabled={index === 0}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 transition-colors hover:border-lime hover:text-lime disabled:opacity-30"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="text-xs font-bold uppercase tracking-widest text-cream/50">Swipe or use arrow keys</p>
          <button
            onClick={next}
            disabled={index === total - 1}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-lime text-night transition-transform hover:scale-105 disabled:opacity-30"
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

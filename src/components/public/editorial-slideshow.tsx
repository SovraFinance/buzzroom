"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { SlideshowData, SlideshowSlideData } from "@/lib/slideshows";
import { cn } from "@/lib/utils";

/**
 * Editorial hero slideshow (homepage + category pages).
 * Data comes fully from the CMS — every slide links to its canonical article.
 */
export function EditorialSlideshow({
  data,
  className,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 66vw, 62vw",
}: {
  data: SlideshowData;
  className?: string;
  sizes?: string;
}) {
  const slides = data.slides;
  const total = slides.length;
  const reducedMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [hidden, setHidden] = useState(false); // browser tab hidden
  const touchStartX = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const autoplayActive = data.autoplayEnabled && total > 1 && !paused && !hovering && !hidden && !reducedMotion;

  const go = useCallback(
    (next: number) => {
      if (total === 0) return;
      setIndex(((next % total) + total) % total);
    },
    [total],
  );
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // Autoplay — the effect re-arms whenever the index changes, so manual navigation resets the timer.
  useEffect(() => {
    if (!autoplayActive) return;
    const ms = data.autoplayInterval * 1000;
    const timer = window.setTimeout(next, ms);
    return () => window.clearTimeout(timer);
  }, [autoplayActive, data.autoplayInterval, next, index]);

  // Pause while the browser tab is hidden.
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // Keyboard navigation.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [prev, next]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    const endX = e.changedTouches[0]?.clientX;
    if (startX === null || endX === undefined || total < 2) return;
    const delta = endX - startX;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) next();
    else prev();
  };

  // Mount images lazily: active slide, its neighbors, and never after the first paint for later slides.
  const imageWindow = useMemo(() => {
    if (total <= 3) return slides.map((_, i) => i);
    const window = new Set<number>();
    for (let d = -1; d <= 1; d++) window.add(((index + d) % total + total) % total);
    if (index === 0) window.add(0); // initial hero stays eager
    return [...window];
  }, [index, slides, total]);

  if (total === 0) return null;

  const slide = slides[index];
  const isFade = data.transitionType === "fade" || reducedMotion;

  return (
    <section
      ref={sectionRef}
      className={cn("group/slideshow relative overflow-hidden rounded-3xl bg-night text-white", className)}
      aria-roledescription="carousel"
      aria-label={slide.eyebrow ? `${slide.eyebrow} featured stories` : "Featured stories"}
      tabIndex={0}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      data-testid="editorial-slideshow"
      data-slide-count={total}
      data-autoplay={autoplayActive ? "on" : "off"}
    >
      {/* Slides — absolutely stacked so images reserve their box (no layout shift) */}
      <div className="relative h-full min-h-[420px] w-full sm:min-h-[540px]">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.article
            key={slide.slideId}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: isFade ? 0 : 64 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, x: isFade ? 0 : -64 }}
            transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
            aria-hidden={false}
            data-slide-active={index}
          >
            <div className="absolute inset-0">
              {slide.imageMediaId ? (
                imageWindow.includes(index) ? (
                  <Image
                    src={`/api/media/${slide.imageMediaId}`}
                    alt={slide.imageAlt}
                    fill
                    sizes={sizes}
                    priority={index === 0}
                    loading={index === 0 ? undefined : "eager"}
                    className="object-cover opacity-90"
                  />
                ) : (
                  <div className="h-full w-full bg-purple/30" aria-hidden />
                )
              ) : (
                <div className="grid h-full place-items-center bg-purple/40 font-heavy text-5xl text-night/60" aria-hidden>
                  {slide.title.slice(0, 1)}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-night via-night/45 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10">
              {slide.eyebrow && (
                <p className="mb-2 font-heavy text-xs uppercase tracking-[0.3em] text-lime sm:mb-3 sm:text-sm">{slide.eyebrow}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-night"
                  style={{ backgroundColor: slide.category.color }}
                >
                  {slide.category.name}
                </span>
                {total > 1 && (
                  <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                )}
              </div>
              <h2 className="mt-3 max-w-3xl font-heavy text-[1.7rem] leading-[1.04] tracking-tight sm:text-4xl lg:text-5xl">
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p className="mt-2 line-clamp-2 max-w-2xl font-display text-sm text-white/75 sm:mt-3 sm:text-base">
                  {slide.subtitle}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70 sm:mt-4 sm:text-sm">
                <Link href={`/author/${slide.author.slug}`} className="font-semibold text-white hover:text-lime">
                  {slide.author.name}
                </Link>
                {slide.publishedLabel && <span>{slide.publishedLabel}</span>}
                <span aria-hidden>·</span>
                <span>{slide.readingTime} min read</span>
              </div>
              <Link
                href={slide.href}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-2.5 font-display text-sm font-bold text-night transition-transform hover:-translate-y-0.5 sm:mt-5 sm:px-6"
              >
                Read Story
              </Link>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      {total > 1 && (
        <>
          {/* Previous / next */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-night/55 text-white backdrop-blur transition-all hover:bg-lime hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:left-5 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-night/55 text-white backdrop-blur transition-all hover:bg-lime hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:right-5 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {/* Pagination dots + autoplay pause toggle */}
          <div className="absolute bottom-3 right-4 z-20 flex items-center gap-2 sm:bottom-5 sm:right-6">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume autoplay" : "Pause autoplay"}
              aria-pressed={paused}
              className="grid h-9 w-9 place-items-center rounded-full bg-night/55 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
          <div className="absolute bottom-4 left-5 z-20 flex items-center gap-2 sm:bottom-6 sm:left-8">
            {slides.map((s, i) => (
              <button
                key={s.slideId}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}: ${s.title}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                  i === index ? "w-8 bg-lime" : "w-2.5 bg-white/40 hover:bg-white/70",
                )}
                data-slide-dot={i}
              />
            ))}
          </div>

          {/* Live region for screen readers */}
          <p className="sr-only" aria-live="polite">
            Slide {index + 1} of {total}: {slide.title}
          </p>
        </>
      )}
    </section>
  );
}

export type { SlideshowSlideData };

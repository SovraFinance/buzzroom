"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Slim editorial progress bar for route transitions. Only appears when a
 * navigation takes longer than 120ms — instant (prefetched) navigations
 * render nothing, so fast clicks never see a fake delay.
 */
export function NavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locationKey = `${pathname}?${searchParams.toString()}`;
  const lastKey = useRef(locationKey);

  // a route change completes the bar and cancels any still-armed timer
  useEffect(() => {
    if (lastKey.current !== locationKey) {
      lastKey.current = locationKey;
      if (timer.current) clearTimeout(timer.current);
      setActive(false);
      setDone(true);
      const hide = setTimeout(() => setDone(false), 350);
      return () => clearTimeout(hide);
    }
  }, [locationKey]);

  // arm the bar on clicks of internal, plain-navigation anchors
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || anchor.target === "_blank") return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      // arm after a short delay so instant navigations never flash the bar
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setActive(true), 120);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  // never leave the bar stuck on the screen
  useEffect(() => {
    if (!active) return;
    const safety = setTimeout(() => {
      setActive(false);
      setDone(false);
    }, 6000);
    return () => clearTimeout(safety);
  }, [active]);

  if (!active && !done) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[200] h-0.5 w-full"
      role="presentation"
    >
      <div
        className={`h-full bg-lime transition-all ${done ? "w-full opacity-0" : "w-2/3 opacity-100"}`}
        style={{
          transitionDuration: done ? "260ms" : "600ms",
          transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}

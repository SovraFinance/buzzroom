"use client";

import { useState } from "react";
import { Link2, Check, Share2 } from "lucide-react";

export function ShareButtons({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  const links = [
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
    },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* dismissed */
      }
    } else {
      copy();
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-xs font-bold uppercase tracking-widest text-muted">Share</span>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="grid h-9 w-9 place-items-center rounded-full border border-line font-display text-xs font-bold transition-colors hover:border-accent hover:text-accent"
          aria-label={`Share on ${l.label}`}
        >
          {l.label.slice(0, 2)}
        </a>
      ))}
      <button
        type="button"
        onClick={copy}
        className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-accent hover:text-accent"
        aria-label="Copy link"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4" />}
      </button>
      <button
        type="button"
        onClick={nativeShare}
        className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-accent hover:text-accent md:hidden"
        aria-label="Share"
      >
        <Share2 className="h-4 w-4" />
      </button>
    </div>
  );
}

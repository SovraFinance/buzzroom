"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, LoaderCircle, ArrowUpRight } from "lucide-react";
import Image from "next/image";

interface Suggestion {
  id: string;
  title: string;
  slug: string;
  category: string;
  categoryColor: string;
  coverUrl: string | null;
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      setResults([]);
      setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { items: Suggestion[] };
          setResults(data.items ?? []);
        }
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query, open]);

  if (!open) return null;

  const submit = () => {
    const q = query.trim();
    if (!q) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[10vh]" role="dialog" aria-modal="true">
      <button aria-label="Close search" className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search className="h-5 w-5 text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Search stories, topics, authors…"
            className="w-full bg-transparent font-display text-lg outline-none placeholder:text-muted"
          />
          {loading && <LoaderCircle className="h-4 w-4 animate-spin text-muted" />}
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-surface-2">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[50vh] overflow-y-auto scroll-slim">
          {query.trim().length >= 2 && results.length === 0 && !loading ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              Nothing found for “{query.trim()}”. Try a different search.
            </p>
          ) : null}
          {results.map((item) => (
            <Link
              key={item.id}
              href={`/article/${item.slug}`}
              onClick={onClose}
              className="group flex items-center gap-4 border-b border-line px-5 py-3 transition-colors last:border-0 hover:bg-surface-2"
            >
              {item.coverUrl ? (
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-surface-2">
                  <Image src={item.coverUrl} alt="" fill sizes="64px" className="object-cover" unoptimized />
                </div>
              ) : (
                <div
                  className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md font-heavy text-sm text-night"
                  style={{ backgroundColor: item.categoryColor }}
                >
                  {item.category.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display font-semibold">{item.title}</p>
                <p className="text-xs uppercase tracking-wide text-muted">{item.category}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          ))}
          {query.trim().length >= 2 && results.length > 0 ? (
            <button
              onClick={submit}
              className="flex w-full items-center justify-center gap-2 bg-surface-2 px-5 py-3 text-sm font-semibold text-accent"
            >
              See all results for “{query.trim()}” <ArrowUpRight className="h-4 w-4" />
            </button>
          ) : null}
          {query.trim().length < 2 && (
            <p className="px-5 py-6 text-center text-xs uppercase tracking-widest text-muted">
              Type to search BUZZROOM
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

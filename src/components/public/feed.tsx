"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LoaderCircle, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn, formatRelative } from "@/lib/utils";

export interface FeedItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  category: { name: string; color: string };
  author: { name: string; slug: string };
  coverMediaId: string | null;
  publishedAt: string;
  readingTime: number;
}

export function Feed({ initial, perPage }: { initial: FeedItem[]; perPage: number }) {
  const [items, setItems] = useState<FeedItem[]>(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(initial.length < perPage);

  async function loadMore() {
    if (loading || done) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/feed?page=${page + 1}&perPage=${perPage}`);
      if (res.ok) {
        const data = (await res.json()) as { items: FeedItem[]; hasMore: boolean };
        // dedupe
        const seen = new Set(items.map((i) => i.id));
        const fresh = data.items.filter((i) => !seen.has(i.id));
        setItems((prev) => [...prev, ...fresh]);
        setPage((p) => p + 1);
        setDone(!data.hasMore);
      } else {
        setDone(true);
      }
    } catch {
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {items.map((item, i) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: (i % perPage) * 0.05 }}
              className={cn("group flex gap-4", i % 3 === 0 && "sm:flex-col")}
            >
              <Link
                href={`/article/${item.slug}`}
                className={cn(
                  "relative block shrink-0 overflow-hidden rounded-2xl bg-surface-2",
                  i % 3 === 0 ? "aspect-[16/9] w-full" : "h-20 w-28 sm:h-24 sm:w-36",
                )}
              >
                {item.coverMediaId ? (
                  <Image
                    src={`/api/media/${item.coverMediaId}`}
                    alt={item.title}
                    fill
                    sizes={i % 3 === 0 ? "(max-width: 640px) 100vw, 50vw" : "144px"}
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center font-heavy text-xl opacity-20">{item.title.slice(0, 1)}</div>
                )}
              </Link>
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: item.category.color }}>
                  {item.category.name}
                </span>
                <h3 className={cn("mt-1 font-display font-bold leading-snug", i % 3 === 0 ? "text-xl" : "text-[15px]")}>
                  <Link href={`/article/${item.slug}`} className="transition-colors hover:text-purple">
                    {item.title}
                  </Link>
                </h3>
                {i % 3 === 0 && item.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted">{item.excerpt}</p>}
                <p className="mt-1.5 text-xs text-muted">
                  <Link href={`/author/${item.author.slug}`} className="font-semibold text-fg hover:text-purple">
                    {item.author.name}
                  </Link>{" "}
                  · {formatRelative(item.publishedAt)} · {item.readingTime} min
                </p>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>

      {!done && (
        <div className="mt-10 text-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-night px-7 font-display text-sm font-bold text-cream transition-all hover:-translate-y-0.5 hover:bg-purple disabled:opacity-60 dark:bg-purple dark:text-white"
          >
            {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {loading ? "Loading…" : "Load more stories"}
          </button>
        </div>
      )}
    </div>
  );
}

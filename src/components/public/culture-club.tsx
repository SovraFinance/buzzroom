"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn, formatRelative } from "@/lib/utils";

export interface CultureItem {
  id: string;
  title: string;
  slug: string;
  category: { name: string; color: string };
  coverMediaId: string | null;
  publishedAt: string;
  readingTime: number;
  tags: string[];
}

const TABS = [
  { key: "music", label: "Music", color: "#FF65B7" },
  { key: "streaming", label: "Movies & TV", color: "#7657FF" },
  { key: "celebrity", label: "Celebrity", color: "#FF713D" },
  { key: "gaming", label: "Gaming", color: "#F2C94C" },
  { key: "pop-culture", label: "Pop Culture", color: "#4263FF" },
];

export function CultureClub({ items }: { items: CultureItem[] }) {
  const [tab, setTab] = useState("music");
  const reduce = useReducedMotion();

  const filtered = items.filter((item) => item.tags.includes(tab));
  const visible = (filtered.length > 0 ? filtered : items).slice(0, 4);

  return (
    <div>
      {/* Tabs */}
      <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Culture Club topics">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={cn(
                "relative rounded-full px-5 py-2 font-display text-sm font-bold transition-all",
                active ? "text-white" : "border border-line text-muted hover:text-fg",
              )}
              style={active ? { backgroundColor: t.color } : undefined}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Cards */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={tab}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {visible.map((item, i) => (
            <motion.article
              key={item.id}
              layout
              className={cn("group flex flex-col", i === 0 && "sm:col-span-2 lg:col-span-2")}
            >
              <Link
                href={`/article/${item.slug}`}
                className={cn(
                  "relative block overflow-hidden rounded-2xl bg-surface-2",
                  i === 0 ? "aspect-[16/9]" : "aspect-[4/3]",
                )}
              >
                {item.coverMediaId ? (
                  <Image
                    src={`/api/media/${item.coverMediaId}`}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center font-heavy text-2xl opacity-20">{item.title.slice(0, 1)}</div>
                )}
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: item.category.color }}
                >
                  {item.category.name}
                </span>
              </Link>
              <div className="mt-3 flex-1">
                <h3 className={cn("font-display font-bold leading-snug", i === 0 ? "text-xl" : "text-[15px]")}>
                  <Link href={`/article/${item.slug}`} className="transition-colors hover:text-purple">
                    {item.title}
                  </Link>
                </h3>
                <p className="mt-1.5 text-xs text-muted">
                  {formatRelative(item.publishedAt)} · {item.readingTime} min read
                </p>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

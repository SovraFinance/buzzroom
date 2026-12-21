"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Menu, X, ArrowUpRight, Zap } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { SearchOverlay } from "./search-overlay";
import { cn } from "@/lib/utils";

export interface HeaderCategory {
  name: string;
  slug: string;
  color: string;
}

export function SiteHeader({
  categories,
  siteName,
  breaking,
}: {
  categories: HeaderCategory[];
  siteName: string;
  breaking: { title: string; slug: string }[];
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <>
      {/* Breaking news strip */}
      {breaking.length > 0 && (
        <div className="relative z-40 overflow-hidden bg-accent text-white">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 py-0.5">
              <Zap className="h-3 w-3" /> Breaking
            </span>
            <div className="ticker-fade min-w-0 flex-1 overflow-hidden">
              <div className="marquee-track flex w-max items-center gap-10">
                {[...breaking, ...breaking].map((b, i) => (
                  <Link key={i} href={`/article/${b.slug}`} className="whitespace-nowrap normal-case hover:underline">
                    {b.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <header
        className={cn(
          "sticky top-0 z-50 border-b border-line backdrop-blur-xl transition-shadow",
          scrolled ? "shadow-[0_1px_0_0_var(--line)]" : "",
        )}
        style={{ background: "var(--nav-bg)" }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <Link href="/" className="group flex items-center gap-2" aria-label={`${siteName} home`}>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-heavy text-sm text-white transition-transform group-hover:rotate-6">
                B
              </span>
              <span className="font-heavy text-lg tracking-tight">{siteName}</span>
            </Link>

            {/* Desktop category chips */}
            <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
              {categories.slice(0, 7).map((c) => (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  className={cn(
                    "group relative rounded-full px-3.5 py-1.5 text-sm font-semibold text-muted transition-colors hover:text-fg",
                    pathname === `/category/${c.slug}` && "text-fg",
                  )}
                >
                  <span
                    className="absolute inset-x-3 -bottom-px h-0.5 origin-left scale-x-0 rounded-full transition-transform duration-200 group-hover:scale-x-100"
                    style={{ backgroundColor: c.color }}
                  />
                  {c.name}
                </Link>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-3.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                aria-label="Open search"
              >
                <Search className="h-4 w-4" />
                <span className="hidden xl:inline">Search</span>
              </button>
              <ThemeToggle />
              <Link
                href="/#newsletter"
                className="hidden items-center gap-1.5 rounded-full bg-cobalt px-4 py-2 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 md:inline-flex"
              >
                Newsletter <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line lg:hidden"
                aria-expanded={menuOpen}
                aria-label="Toggle menu"
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-line bg-surface lg:hidden">
            <nav aria-label="Sections mobile" className="mx-auto grid max-w-7xl grid-cols-2 gap-2 px-4 py-4 sm:grid-cols-3">
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 font-display font-semibold"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </Link>
              ))}
              <Link
                href="/#newsletter"
                className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 font-display font-semibold text-white sm:col-span-3"
              >
                Subscribe to the newsletter <ArrowUpRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

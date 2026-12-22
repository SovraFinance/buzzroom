import Link from "next/link";
import type { Category } from "@prisma/client";
import { XIcon, InstagramIcon, YouTubeIcon, TikTokIcon } from "./social-icons";

export function SiteFooter({
  categories,
  socials,
  siteName,
  tagline,
}: {
  categories: Category[];
  socials: { twitter: string; instagram: string; tiktok: string; youtube: string; linkedin: string };
  siteName: string;
  tagline: string;
}) {
  const year = new Date().getFullYear();
  const socialLinks = [
    socials.instagram && { href: socials.instagram, label: "Instagram", icon: InstagramIcon },
    socials.tiktok && { href: socials.tiktok, label: "TikTok", icon: TikTokIcon },
    socials.youtube && { href: socials.youtube, label: "YouTube", icon: YouTubeIcon },
    socials.twitter && { href: socials.twitter, label: "X / Twitter", icon: XIcon },
  ].filter(Boolean) as Array<{ href: string; label: string; icon: (p: { className?: string }) => React.ReactNode }>;

  return (
    <footer className="mt-24 bg-night text-cream">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {/* Big brand line */}
        <div className="mb-14 border-b border-white/10 pb-10">
          <p className="font-heavy text-[clamp(2rem,6vw,4.5rem)] leading-none tracking-tight text-cream">
            The internet has
            <br />
            <span className="text-lime">a lot</span> <span className="text-pink">to say.</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.2fr_1fr_1fr_1fr_1fr]">
          {/* Brand panel */}
          <div>
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-purple font-heavy text-white">B</span>
              <span className="font-heavy text-xl tracking-tight">{siteName}</span>
            </Link>
            <p className="mt-4 max-w-xs font-display text-sm text-cream/70">{tagline}</p>
            <p className="mt-2 max-w-xs text-xs text-cream/50">
              A demonstration publication — all stories, events and people on this site are fictional sample content.
            </p>
            {socialLinks.length > 0 && (
              <div className="mt-6 flex gap-2">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-cream/70 transition-all hover:-translate-y-0.5 hover:border-lime hover:text-lime"
                  >
                    <s.icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <nav aria-label="Explore footer">
            <h3 className="font-heavy text-sm uppercase tracking-wider text-cream/60">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["Buzz Now", "/buzz-now"],
                ["Quick Reads", "/microblog"],
                ["Playground", "/playground"],
                ["What's On", "/events"],
                ["Watch This", "/watch"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-cream/80 transition-colors hover:text-lime">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Categories footer">
            <h3 className="font-heavy text-sm uppercase tracking-wider text-cream/60">Sections</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="text-cream/80 transition-colors hover:text-lime">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company footer">
            <h3 className="font-heavy text-sm uppercase tracking-wider text-cream/60">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["About", "/about"],
                ["Contact", "/contact"],
                ["Editorial Policy", "/editorial-policy"],
                ["Authors", "/authors"],
                ["Search", "/search"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-cream/80 transition-colors hover:text-lime">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal footer">
            <h3 className="font-heavy text-sm uppercase tracking-wider text-cream/60">Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["Privacy Policy", "/privacy"],
                ["Terms of Service", "/terms"],
                ["RSS Feed", "/rss.xml"],
                ["Sitemap", "/sitemap.xml"],
              ].map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="text-cream/80 transition-colors hover:text-lime">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-cream/50 sm:flex-row sm:items-center">
          <p>© {year} {siteName}. All stories are fictional demo content.</p>
          <p className="font-display uppercase tracking-widest">The Internet Has A Lot To Say.</p>
        </div>
      </div>
    </footer>
  );
}

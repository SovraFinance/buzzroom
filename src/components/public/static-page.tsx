import Link from "next/link";

export function StaticPage({
  title,
  kicker,
  intro,
  children,
}: {
  title: string;
  kicker?: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
      <nav className="mb-8 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-accent">Home</Link>
        <span className="mx-1.5 text-line">/</span>
        <span className="text-fg">{title}</span>
      </nav>
      {kicker && <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-accent">{kicker}</p>}
      <h1 className="font-heavy text-5xl tracking-tight">{title}</h1>
      {intro && <p className="mt-5 font-display text-xl text-muted">{intro}</p>}
      <div className="mt-10 space-y-6 text-[15px] leading-relaxed [&_h2]:mt-10 [&_h2]:font-heavy [&_h2]:text-2xl [&_h2]:tracking-tight [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_p]:text-muted [&_a]:text-accent [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1.5 [&_li]:text-muted">
        {children}
      </div>
    </div>
  );
}

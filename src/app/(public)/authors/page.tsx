import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Authors",
  description: "Meet the BUZZROOM editorial team.",
  alternates: { canonical: "/authors" },
};

export default async function AuthorsPage() {
  const authors = await prisma.author.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { name: "asc" },
    include: { _count: { select: { articles: { where: { status: "PUBLISHED", deletedAt: null } } } } },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">The team</h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          Writers, editors and culture nerds making BUZZROOM move.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {authors.map((a) => (
          <Link
            key={a.id}
            href={`/authors/${a.slug}`}
            className="group rounded-3xl border border-line bg-surface p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="relative h-24 w-24 overflow-hidden rounded-2xl bg-surface-2">
              {a.avatarMediaId ? (
                <Image src={`/api/media/${a.avatarMediaId}`} alt={a.name} fill sizes="96px" className="object-cover" />
              ) : (
                <div className="grid h-full place-items-center font-heavy text-2xl text-accent">{a.name.slice(0, 1)}</div>
              )}
            </div>
            <h2 className="mt-4 font-display text-xl font-bold group-hover:text-accent">{a.name}</h2>
            {a.position && <p className="text-xs font-semibold uppercase tracking-wider text-accent">{a.position}</p>}
            {a.bio && <p className="mt-3 line-clamp-3 text-sm text-muted">{a.bio}</p>}
            <p className="mt-4 text-xs font-semibold text-muted">{a._count.articles} published stories</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

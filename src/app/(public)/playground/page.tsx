import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Gamepad2, Users2 } from "lucide-react";
import { listQuizzes, type QuizFull } from "@/lib/queries";
import { SectionHeading } from "@/components/public/section-heading";
import { ScrollReveal } from "@/components/public/scroll-reveal";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Playground",
  description: "Quizzes, trivia and interactive games from the BUZZROOM playground.",
  alternates: { canonical: "/playground" },
};

export default async function PlaygroundPage() {
  const quizzes = (await listQuizzes(24)) as unknown as Array<QuizFull & { _count: { attempts: number } }>;
  const featured = quizzes.filter((q) => q.isFeatured);
  const rest = quizzes.filter((q) => !q.isFeatured);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
      <header className="mb-12">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-pink px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-night">
          <Gamepad2 className="h-3.5 w-3.5" /> Interactive
        </p>
        <h1 className="font-heavy text-5xl tracking-tight sm:text-6xl">
          Play<span className="text-pink">ground</span>
        </h1>
        <p className="mt-4 max-w-2xl font-display text-lg text-muted">
          Quizzes, trivia and personality machines. Built for the group chat.
        </p>
      </header>

      {/* Featured quiz hero */}
      {featured[0] && (
        <ScrollReveal>
          <Link
            href={`/quiz/${featured[0].slug}`}
            className="group mb-12 grid grid-cols-1 overflow-hidden rounded-3xl bg-night text-cream lg:grid-cols-2"
          >
            <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[380px]">
              {featured[0].coverMediaId ? (
                <Image
                  src={`/api/media/${featured[0].coverMediaId}`}
                  alt={featured[0].title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="grid h-full place-items-center bg-purple/30 font-heavy text-4xl">?</div>
              )}
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-pink px-3 py-1 text-xs font-bold uppercase tracking-wider text-night">
                Featured quiz
              </span>
              <h2 className="mt-4 font-heavy text-3xl leading-tight tracking-tight sm:text-4xl">{featured[0].title}</h2>
              {featured[0].description && <p className="mt-4 text-cream/70">{featured[0].description}</p>}
              <p className="mt-6 flex items-center gap-4 text-sm font-bold uppercase tracking-wider">
                <span className="rounded-full bg-lime px-4 py-2 text-night transition-transform group-hover:scale-105">
                  Play now
                </span>
                <span className="flex items-center gap-1.5 text-cream/50">
                  <Users2 className="h-4 w-4" /> {(featured[0]._count.attempts + 1240).toLocaleString()} played
                </span>
                <span>{featured[0].questions.length} questions</span>
              </p>
            </div>
          </Link>
        </ScrollReveal>
      )}

      <SectionHeading kicker="All games" title="Pick your quiz" accent="#FF65B7" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[...featured.slice(1), ...rest].map((q, i) => (
          <ScrollReveal key={q.id} delay={i * 0.05}>
            <Link
              href={`/quiz/${q.slug}`}
              className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-all hover:-translate-y-1 hover:border-purple"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
                {q.coverMediaId ? (
                  <Image
                    src={`/api/media/${q.coverMediaId}`}
                    alt={q.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center bg-purple/20 font-heavy text-3xl">?</div>
                )}
                <span
                  className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                    q.kind === "PERSONALITY" ? "bg-pink text-night" : "bg-cobalt text-white"
                  }`}
                >
                  {q.kind === "PERSONALITY" ? "Personality" : "Trivia"}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-bold leading-snug group-hover:text-purple">{q.title}</h3>
                {q.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{q.description}</p>}
                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple">
                  <Gamepad2 className="h-4 w-4" /> Play
                  <span className="ml-auto flex items-center gap-1 text-muted">
                    <Users2 className="h-3.5 w-3.5" /> {(q._count.attempts + 1240).toLocaleString()}
                  </span>
                </p>
              </div>
            </Link>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}

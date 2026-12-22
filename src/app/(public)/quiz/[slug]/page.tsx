import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getQuizBySlug, type QuizFull } from "@/lib/queries";
import { QuizPlayer } from "@/components/public/quiz-player";
import { ShareButtons } from "@/components/public/share-buttons";

export const revalidate = 60;

// ISR: published quizzes prerender at build; new ones render on demand and cache
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const rows = await prisma.quiz.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, deletedAt: null },
    select: { slug: true },
  });
  return rows.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const quiz = await getQuizBySlug(slug);
  if (!quiz) return { title: "Quiz not found" };
  return {
    title: quiz.seoTitle ?? quiz.title,
    description: quiz.seoDescription ?? quiz.description ?? undefined,
    alternates: { canonical: `/quiz/${quiz.slug}` },
    openGraph: { title: quiz.title, description: quiz.description ?? undefined },
    twitter: { card: "summary_large_image", title: quiz.title },
  };
}

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const quiz = (await getQuizBySlug(slug)) as unknown as QuizFull | null;
  if (!quiz) notFound();

  return (
    <div className="pb-20">
      <header className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <nav className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-purple">Home</Link>
          <span className="mx-1.5 text-line">/</span>
          <Link href="/playground" className="hover:text-purple">Playground</Link>
          <span className="mx-1.5 text-line">/</span>
          <span className="text-fg">{quiz.title}</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              quiz.kind === "PERSONALITY" ? "bg-pink text-night" : "bg-cobalt text-white"
            }`}
          >
            {quiz.kind === "PERSONALITY" ? "Personality quiz" : "Trivia quiz"}
          </span>
          <ShareButtons title={quiz.title} path={`/quiz/${quiz.slug}`} />
        </div>
        <h1 className="mt-5 font-heavy text-4xl leading-[1.03] tracking-tight sm:text-5xl">{quiz.title}</h1>
        {quiz.description && <p className="mt-4 font-display text-xl text-muted">{quiz.description}</p>}
      </header>

      <section className="mx-auto mt-10 px-4 sm:px-6" aria-label="Quiz">
        <QuizPlayer
          quiz={{
            slug: quiz.slug,
            title: quiz.title,
            kind: quiz.kind,
            questions: quiz.questions.map((q) => ({
              id: q.id,
              prompt: q.prompt,
              answers: q.answers.map((a) => ({
                id: a.id,
                text: a.text,
                resultId: a.resultId,
                isCorrect: a.isCorrect,
              })),
            })),
            results: quiz.results.map((r) => ({
              id: r.id,
              title: r.title,
              description: r.description,
              minScore: r.minScore,
              imageId: r.imageId,
            })),
          }}
        />
      </section>
    </div>
  );
}

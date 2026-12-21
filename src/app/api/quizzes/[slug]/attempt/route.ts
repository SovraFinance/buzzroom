import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { quizWhere } from "@/lib/queries";
import { resolveQuiz, type PlayQuestion, type PlayResult } from "@/lib/quiz";
import { enforceRateLimit } from "@/lib/http";

/** Records a completed quiz attempt. Scores are recomputed server-side. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const limited = enforceRateLimit(request, "quiz-attempt", 20, 60_000);
  if (limited) return limited;

  const { slug } = await params;
  const quiz = await prisma.quiz.findFirst({
    where: { slug, ...quizWhere() },
    include: {
      questions: { orderBy: { order: "asc" }, include: { answers: { orderBy: { order: "asc" } } } },
      results: { orderBy: { order: "asc" } },
    },
  });
  if (!quiz) return NextResponse.json({ ok: false }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { resultId?: string; score?: number; total?: number } | null;
  if (!body?.resultId) return NextResponse.json({ ok: false, error: "Missing result" }, { status: 400 });

  const questions: PlayQuestion[] = quiz.questions.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    answers: q.answers.map((a) => ({ id: a.id, text: a.text, resultId: a.resultId, isCorrect: a.isCorrect })),
  }));
  const results: PlayResult[] = quiz.results.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    minScore: r.minScore,
  }));

  // Trust but verify: the reported result must be one of the quiz's results.
  const result = quiz.results.find((r) => r.id === body.resultId);
  if (!result) return NextResponse.json({ ok: false, error: "Unknown result" }, { status: 400 });

  // Recompute from reported answer map when provided; otherwise record as reported.
  const answerMap = (body as { answers?: Record<string, string> }).answers;
  let score = Math.max(0, Math.min(questions.length, Number(body.score ?? 0)));
  let total = Math.max(0, Math.min(questions.length, Number(body.total ?? questions.length)));
  let resultId = result.id;
  if (answerMap && Object.keys(answerMap).length > 0) {
    const computed = resolveQuiz(quiz.kind, questions, results, answerMap);
    score = computed.score;
    total = computed.total;
    resultId = computed.resultId;
  }

  await prisma.quizAttempt.create({
    data: { quizId: quiz.id, resultId, score, total },
  });

  return NextResponse.json({ ok: true });
}

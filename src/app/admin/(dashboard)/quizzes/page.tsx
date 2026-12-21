import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { QuizManager } from "@/components/admin/quiz-manager";
import { SectionTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function QuizzesPage() {
  await requirePermission("articles:create");
  const quizzes = await prisma.quiz.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { questions: true, attempts: true } } },
  });

  return (
    <>
      <SectionTitle title="Playground" subtitle="Quizzes with questions, scoring, results and attempt tracking." />
      <QuizManager
        quizzes={quizzes.map((q) => ({
          id: q.id,
          title: q.title,
          slug: q.slug,
          status: q.status,
          kind: q.kind,
          coverMediaId: q.coverMediaId,
          isFeatured: q.isFeatured,
          questionCount: q._count.questions,
          attemptCount: q._count.attempts,
        }))}
      />
    </>
  );
}

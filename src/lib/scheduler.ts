import { prisma } from "@/lib/db";

/**
 * Server-side scheduled publishing.
 * Runs reliably inside the Node.js server process (started from
 * instrumentation.ts) and never depends on an open browser tab.
 */
export async function publishDueScheduledArticles(): Promise<{ published: number; articles: string[] }> {
  const now = new Date();
  const due = await prisma.article.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now }, deletedAt: null },
    select: { id: true, title: true, scheduledAt: true },
  });

  for (const article of due) {
    try {
      await prisma.article.update({
        where: { id: article.id },
        data: { status: "PUBLISHED", publishedAt: article.scheduledAt ?? now, scheduledAt: null },
      });
    } catch (error) {
      console.error(`[scheduler] failed to publish ${article.id}`, error);
    }
  }

  if (due.length > 0) {
    try {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    } catch {
      /* outside request scope in some runtimes — ISR timers will catch up */
    }
  }

  return { published: due.length, articles: due.map((a) => a.title) };
}

let started = false;

export function startScheduler() {
  if (started) return;
  started = true;
  const intervalMs = 60_000;
  console.info("[scheduler] scheduled-publishing worker started (every 60s)");
  const tick = async () => {
    try {
      const result = await publishDueScheduledArticles();
      if (result.published > 0) {
        console.info(`[scheduler] auto-published ${result.published} article(s):`, result.articles);
      }
    } catch (error) {
      console.error("[scheduler] tick failed", error);
    }
  };
  void tick();
  setInterval(tick, intervalMs);
}

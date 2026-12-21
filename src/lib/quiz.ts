import type { QuizQuestion, QuizResult } from "@prisma/client";

export interface PlayQuestion {
  id: string;
  prompt: string;
  answers: Array<{ id: string; text: string; resultId?: string | null; isCorrect?: boolean }>;
}

export interface PlayResult {
  id: string;
  title: string;
  description: string;
  minScore?: number | null;
  imageId?: string | null;
}

export type AnswerMap = Record<string, string>; // questionId -> answerId

/**
 * Personality scoring: every answer maps to a result; the result with the most
 * picks wins (ties resolve to the earliest-defined result).
 */
export function resolvePersonality(
  questions: PlayQuestion[],
  results: PlayResult[],
  answerMap: AnswerMap,
): { resultId: string; score: number; total: number } {
  const tally = new Map<string, number>();
  let total = 0;
  for (const q of questions) {
    const answerId = answerMap[q.id];
    if (!answerId) continue;
    total += 1;
    const answer = q.answers.find((a) => a.id === answerId);
    const resultId = answer?.resultId;
    if (resultId) tally.set(resultId, (tally.get(resultId) ?? 0) + 1);
  }
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);
  const order = new Map(results.map((r, i) => [r.id, i]));
  ranked.sort((a, b) => b[1] - a[1] || (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99));
  const winner = ranked[0];
  const fallback = results[0]?.id ?? "";
  const resultId = winner && results.some((r) => r.id === winner[0]) ? winner[0] : fallback;
  return { resultId, score: winner?.[1] ?? 0, total };
}

/**
 * Knowledge scoring: count correct answers; result = the one with the highest
 * minScore that the player reached.
 */
export function resolveKnowledge(
  questions: PlayQuestion[],
  results: PlayResult[],
  answerMap: AnswerMap,
): { resultId: string; score: number; total: number } {
  let score = 0;
  let total = 0;
  for (const q of questions) {
    const answerId = answerMap[q.id];
    if (!answerId) continue;
    total += 1;
    const answer = q.answers.find((a) => a.id === answerId);
    if (answer?.isCorrect) score += 1;
  }
  const eligible = results
    .filter((r) => (r.minScore ?? 0) <= score)
    .sort((a, b) => (b.minScore ?? 0) - (a.minScore ?? 0));
  const resultId = eligible[0]?.id ?? results[0]?.id ?? "";
  return { resultId, score, total };
}

export function resolveQuiz(
  kind: "PERSONALITY" | "KNOWLEDGE",
  questions: PlayQuestion[],
  results: PlayResult[],
  answerMap: AnswerMap,
): { resultId: string; score: number; total: number } {
  return kind === "KNOWLEDGE"
    ? resolveKnowledge(questions, results, answerMap)
    : resolvePersonality(questions, results, answerMap);
}

/** Extract a YouTube video id from common URL shapes (or a raw id). */
export function youtubeIdFromUrl(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{6,20})/i,
    /(?:youtu\.be\/)([\w-]{6,20})/i,
    /(?:youtube\.com\/(?:embed|shorts|live)\/)([\w-]{6,20})/i,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  if (/^[\w-]{6,20}$/.test(url.trim())) return url.trim();
  return null;
}

export type { QuizQuestion, QuizResult };

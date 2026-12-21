"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw, Trophy, PartyPopper } from "lucide-react";
import { resolveQuiz, type PlayQuestion, type PlayResult, type AnswerMap } from "@/lib/quiz";
import { ShareButtons } from "./share-buttons";
import { cn } from "@/lib/utils";

const ANSWER_COLORS = ["#7657FF", "#FF713D", "#FF65B7", "#4263FF", "#00B39F", "#F2C94C"];

export interface QuizPlayerProps {
  quiz: {
    slug: string;
    title: string;
    kind: "PERSONALITY" | "KNOWLEDGE";
    questions: PlayQuestion[];
    results: PlayResult[];
  };
}

export function QuizPlayer({ quiz }: QuizPlayerProps) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(-1); // -1 = intro, 0..n-1 questions, n = result
  const [answers, setAnswers] = useState<AnswerMap>({});

  const result = useMemo(() => {
    if (step < quiz.questions.length) return null;
    return resolveQuiz(quiz.kind, quiz.questions, quiz.results, answers);
  }, [step, quiz, answers]);

  const resultData = result ? quiz.results.find((r) => r.id === result.resultId) ?? quiz.results[0] : null;
  const total = quiz.questions.length;
  const finished = step >= total;

  function pick(questionId: string, answerId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: answerId }));
    // small delay so the selection color registers
    setTimeout(() => setStep((s) => Math.min(total, s + 1)), 280);
  }

  async function reportAttempt(resultId: string, score: number, totalAns: number) {
    try {
      await fetch(`/api/quizzes/${quiz.slug}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resultId, score, total: totalAns }),
      });
    } catch {
      /* analytics only */
    }
  }

  const reportedRef = useRef(false);
  useEffect(() => {
    if (finished && result && resultData && !reportedRef.current) {
      reportedRef.current = true;
      void reportAttempt(result.resultId, result.score, result.total);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, result?.resultId]);

  function restart() {
    setAnswers({});
    setStep(-1);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="overflow-hidden rounded-3xl bg-night text-cream">
        {/* Progress bar */}
        {step >= 0 && !finished && (
          <div className="h-2 bg-white/10">
            <motion.div
              className="h-full bg-lime"
              animate={{ width: `${((step + 1) / total) * 100}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <AnimatePresence mode="wait">
            {/* INTRO */}
            {step === -1 && (
              <motion.div
                key="intro"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -16 }}
                transition={{ duration: 0.4 }}
                className="text-center"
              >
                <p className="font-heavy text-[clamp(2rem,6vw,3.4rem)] leading-none tracking-tight">
                  <span className="text-lime">?</span> Quiz time
                </p>
                <h2 className="mt-6 font-display text-2xl font-bold sm:text-3xl">{quiz.title}</h2>
                <p className="mx-auto mt-4 max-w-lg text-cream/70">
                  {quiz.questions.length} questions ·{" "}
                  {quiz.kind === "PERSONALITY" ? "there are no wrong answers, only vibes" : "answers actually matter here"}
                </p>
                <button
                  onClick={() => setStep(0)}
                  className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-lime px-8 font-display text-lg font-bold text-night transition-transform hover:scale-105"
                >
                  Start quiz <ArrowRight className="h-5 w-5" />
                </button>
              </motion.div>
            )}

            {/* QUESTION */}
            {step >= 0 && step < total && (
              <motion.div
                key={`q-${step}`}
                initial={reduce ? false : { opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -60 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime">
                  Question {step + 1} / {total}
                </p>
                <h2 className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">
                  {quiz.questions[step].prompt}
                </h2>
                <div className="mt-8 grid gap-3">
                  {quiz.questions[step].answers.map((a, i) => {
                    const selected = answers[quiz.questions[step].id] === a.id;
                    return (
                      <button
                        key={a.id}
                        onClick={() => pick(quiz.questions[step].id, a.id)}
                        className={cn(
                          "group flex items-center gap-4 rounded-2xl border-2 px-5 py-4 text-left font-display text-base font-bold transition-all",
                          selected
                            ? "border-transparent text-white"
                            : "border-white/15 hover:-translate-y-0.5 hover:border-white/40",
                        )}
                        style={selected ? { backgroundColor: ANSWER_COLORS[i % ANSWER_COLORS.length] } : undefined}
                      >
                        <span
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-lg font-heavy text-sm",
                            selected ? "bg-white/25 text-white" : "bg-white/10 text-cream/70",
                          )}
                        >
                          {String.fromCharCode(65 + i)}
                        </span>
                        {a.text}
                      </button>
                    );
                  })}
                </div>
                {step > 0 && (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-cream/50 hover:text-cream"
                  >
                    <ArrowLeft className="h-4 w-4" /> Previous question
                  </button>
                )}
              </motion.div>
            )}

            {/* RESULT */}
            {finished && resultData && (
              <motion.div
                key="result"
                initial={reduce ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="text-center"
              >
                <motion.div
                  initial={reduce ? false : { scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}
                  className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-lime text-night"
                >
                  {quiz.kind === "PERSONALITY" ? <PartyPopper className="h-9 w-9" /> : <Trophy className="h-9 w-9" />}
                </motion.div>

                <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-lime">
                  {quiz.kind === "PERSONALITY" ? "Your vibe is" : "Your score"}
                </p>
                {quiz.kind === "KNOWLEDGE" && (
                  <p className="mt-2 font-heavy text-4xl text-cream">
                    {result?.score} / {result?.total}
                  </p>
                )}
                <h2 className="mt-3 font-heavy text-3xl leading-tight tracking-tight sm:text-4xl text-lime">
                  {resultData.title}
                </h2>
                <p className="mx-auto mt-4 max-w-lg font-display text-lg text-cream/80">{resultData.description}</p>

                {resultData.imageId && (
                  <div className="relative mx-auto mt-8 aspect-[16/9] w-full max-w-md overflow-hidden rounded-2xl">
                    <Image src={`/api/media/${resultData.imageId}`} alt={resultData.title} fill sizes="448px" className="object-cover" />
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={restart}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-lime px-6 font-display text-sm font-bold text-night transition-transform hover:scale-105"
                  >
                    <RotateCcw className="h-4 w-4" /> Play again
                  </button>
                  <Link
                    href="/playground"
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 font-display text-sm font-bold transition-colors hover:border-lime hover:text-lime"
                  >
                    More quizzes
                  </Link>
                </div>
                <div className="mt-6 flex justify-center">
                  <ShareButtons title={`I got “${resultData.title}” — ${quiz.title}`} path={`/quiz/${quiz.slug}`} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

"use client";

import type { ActionResult } from "@/lib/actions/articles";

/** A CMS server action response that never arrives is treated as lost after this long. */
export const ACTION_TIMEOUT_MS = 120_000;

/**
 * Test hook: E2E tests shorten the lost-response timeout via an init script
 * (`window.__cmsActionTimeoutMs`). Production never sets it and gets the default.
 */
function effectiveTimeoutMs(): number {
  if (typeof window === "undefined") return ACTION_TIMEOUT_MS;
  const override = (window as unknown as { __cmsActionTimeoutMs?: number }).__cmsActionTimeoutMs;
  return typeof override === "number" && override > 0 ? override : ACTION_TIMEOUT_MS;
}

export interface ActionRun {
  /** start/stop the visible busy state (button spinner, row opacity) */
  setBusy: (busy: boolean) => void;
  /** standardized toast */
  toast: (message: string, tone?: "success" | "error") => void;
  /** called when the response is lost or times out — the manager reloads to reveal the truth */
  onLost?: () => void;
}

/**
 * Runs a CMS server action with consistent busy, success, timeout and error handling.
 *
 * - busy is always cleared (finally), so a failed call can always be retried
 * - a thrown action (network failure / lost response) shows an honest toast; the write
 *   may still have committed server-side, so onLost() reloads to reveal the real state
 * - a response that never arrives is treated as lost after ACTION_TIMEOUT_MS
 *
 * Returns null when the outcome is unknown (lost/timed out) — callers must stop.
 */
export async function runAdminAction<T = unknown>(
  fn: () => Promise<ActionResult<T>>,
  run: ActionRun,
): Promise<ActionResult<T> | null> {
  run.setBusy(true);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pending = fn();
  // the race below owns the outcome; swallow late rejections so a response that
  // arrives (or fails) after a timeout does not become an unhandled rejection
  pending.catch(() => undefined);
  try {
    return await Promise.race([
      pending,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("cms-action-timeout")), effectiveTimeoutMs());
      }),
    ]);
  } catch {
    run.toast("The request didn't complete — reloading to check whether it was saved.", "error");
    run.onLost?.();
    return null;
  } finally {
    if (timer) clearTimeout(timer);
    run.setBusy(false);
  }
}

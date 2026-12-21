"use client";

import { useEffect, useRef } from "react";

/** Fire-and-forget view tracking for engagement data (Popular This Week). */
export function ViewTracker({ articleId }: { articleId: string }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const key = `bzr-view-${articleId}`;
    // one view per session per article
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch(`/api/articles/${articleId}/view`, { method: "POST" }).catch(() => {});
  }, [articleId]);
  return null;
}

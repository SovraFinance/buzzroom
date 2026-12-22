import { test } from "@playwright/test";

/**
 * Responsive overflow audit (spec: scrollWidth vs clientWidth per viewport).
 * Run: E2E_BASE_URL=<base> npx playwright test tests/e2e/responsive-audit.spec.ts
 * Env PAGES + VIEWPORTS optional (comma-separated paths / widths).
 * Usage modes:
 *   AUDIT=report  → list offending elements per page/viewport
 *   AUDIT=assert  → fail when any page overflows (default)
 */

const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100";
const MODE = process.env.AUDIT ?? "assert";

const PAGES = (process.env.AUDIT_PAGES ?? "/,/buzz-now,/category/news,/category/entertainment,/article/inside-the-3-a-m-festival-rave-that-rewrote-this-summers-rulebook,/author/maya-reyes,/microblog,/microblog/pov-you-went-outside-this-weekend,/playground,/quiz/which-internet-personality-matches-your-vibe,/events,/events/neon-skyline-festival-2027,/watch,/search?q=music,/about,/contact").split(",");
const VIEWPORTS = (process.env.AUDIT_VIEWPORTS ?? "320,375,390,430,768,1024,1440").split(",").map(Number);

const VIEWPORT_LABELS: Record<number, string> = {
  320: "320px small mobile",
  375: "375px mobile",
  390: "390px mobile",
  430: "430px large mobile",
  768: "768px tablet",
  1024: "1024px laptop",
  1440: "1440px desktop",
};

interface Offender {
  tag: string;
  cls: string;
  right: number;
  width: number;
  text: string;
}

const results: string[] = [];
let totalOverflow = 0;

for (const vp of VIEWPORTS) {
  test.describe.serial(() => {
    test(`audit @ ${vp}px`, async ({ page }) => {
      await page.setViewportSize({ width: vp, height: 900 });
      for (const path of PAGES) {
        await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
        await page.waitForTimeout(700); // hydration + images settle

        const audit = await page.evaluate(() => {
          const doc = document.documentElement;
          const clientW = doc.clientWidth;
          const scrollW = doc.scrollWidth;
          const overflows = scrollW > clientW + 1;

          const offenders: Offender[] = [];
          if (overflows) {
            const all = Array.from(document.querySelectorAll("*"));
            for (const el of all) {
              const rect = el.getBoundingClientRect();
              if (rect.right > clientW + 2 && rect.width > 24) {
                // skip elements inside an intentional horizontal scroller
                let p: HTMLElement | null = el.parentElement;
                let insideScroller = false;
                while (p) {
                  const style = getComputedStyle(p);
                  if (
                    (style.overflowX === "auto" || style.overflowX === "scroll" || style.overflowX === "hidden") &&
                    p.scrollWidth > p.clientWidth
                  ) {
                    insideScroller = true;
                    break;
                  }
                  p = p.parentElement;
                }
                if (insideScroller) continue;
                offenders.push({
                  tag: el.tagName.toLowerCase(),
                  cls: (el.className && typeof el.className === "string" ? el.className : "").slice(0, 90),
                  right: Math.round(rect.right),
                  width: Math.round(rect.width),
                  text: (el.textContent ?? "").trim().slice(0, 50),
                });
              }
            }
            // dedupe by cls+right, keep first 8
            const seen = new Set<string>();
            return {
              scrollW,
              clientW,
              overflows,
              offenders: offenders.filter((o) => {
                const k = `${o.cls}|${o.right}`;
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
              }).slice(0, 8),
            };
          }
          return { scrollW, clientW, overflows: false, offenders: [] };
        });

        const label = `${VIEWPORT_LABELS[vp] ?? vp + "px"} · ${path}`;
        if (audit.overflows) {
          totalOverflow += 1;
          const line = `✗ OVERFLOW ${label} — scrollWidth ${audit.scrollW} > clientWidth ${audit.clientW}`;
          results.push(line);
          console.log(line);
          for (const o of audit.offenders) {
            const detail = `   · <${o.tag}> right=${o.right} w=${o.width} cls="${o.cls}" "${o.text}"`;
            results.push(detail);
            console.log(detail);
          }
        } else {
          const line = `✓ ${label} (scrollWidth ${audit.scrollW} = clientWidth ${audit.clientW})`;
          results.push(line);
          console.log(line);
        }
      }
    });
  });
}

test.afterAll(async () => {
  console.log("\n================ AUDIT SUMMARY ================");
  for (const line of results) console.log(line);
  console.log(`overflowing page/viewport combos: ${totalOverflow}`);
  if (MODE === "assert" && totalOverflow > 0) {
    throw new Error(`${totalOverflow} responsive overflow(s) found`);
  }
});

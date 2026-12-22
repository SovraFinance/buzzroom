import { test } from "@playwright/test";

/**
 * One-off performance measurement harness (not a regression gate).
 * Measures, on the LIVE site: full-load LCP/CLS, client-side article
 * navigation duration, and image/JS transfer sizes. Mobile + desktop.
 */

const BASE = process.env.E2E_BASE_URL ?? "https://buzzroom-plum.vercel.app";
const ARTICLE_PATH = "/article/inside-the-3-a-m-festival-rave-that-rewrote-this-summers-rulebook";

async function installMetrics(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    (window as unknown as { __metrics: Record<string, number[]> }).__metrics = { lcp: [], cls: [], nav: [], click: [] };
    const w = window as unknown as { __metrics: Record<string, number[]> };
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        if (entries.length) w.__metrics.lcp.push(Math.round(entries[entries.length - 1].startTime));
      }).observe({ type: "largest-contentful-paint", buffered: true } as PerformanceObserverInit);
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
          if (!e.hadRecentInput) w.__metrics.cls.push(e.value);
        }
      }).observe({ type: "layout-shift", buffered: true } as PerformanceObserverInit);
    } catch {
      /* observers unsupported — metrics stay empty */
    }
  });
}

async function report(page: import("@playwright/test").Page, label: string) {
  const m = await page.evaluate(() => {
    const w = window as unknown as { __metrics: Record<string, number[]> };
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const images = resources.filter((r) => r.name.includes("/api/media") || r.name.includes("_next/image"));
    const js = resources.filter((r) => r.name.endsWith(".js"));
    const jsBytes = js.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    const imgBytes = images.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    return {
      lcp: Math.max(0, ...(w.__metrics.lcp ?? [0])),
      cls: Number((w.__metrics.cls ?? []).reduce((a, b) => a + b, 0).toFixed(3)),
      ttfb: nav ? Math.round(nav.responseStart) : -1,
      domLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : -1,
      loaded: nav ? Math.round(nav.loadEventEnd) : -1,
      jsRequests: js.length,
      jsKB: Math.round(jsBytes / 1024),
      imgRequests: images.length,
      imgKB: Math.round(imgBytes / 1024),
    };
  });
  console.log(
    `[${label}] LCP=${m.lcp}ms CLS=${m.cls} TTFB=${m.ttfb}ms DCL=${m.domLoaded}ms load=${m.loaded}ms | JS: ${m.jsRequests} req / ${m.jsKB} KB | images: ${m.imgRequests} req / ${m.imgKB} KB`,
  );
}

test.describe("performance measurement", () => {
  test("desktop: full load + client-side article navigation", async ({ page }) => {
    await installMetrics(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const t = Date.now();
    await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 90_000 });
    console.log(`[desktop] homepage goto+load: ${Date.now() - t}ms`);
    await page.waitForTimeout(1200);
    await report(page, "desktop home");

    // click through to the article from the homepage feed (JS click: the marquee
    // track never stops moving, so Playwright's hit-target stability check waits forever)
    await page.locator(`main a[href='${ARTICLE_PATH}']:not(.whitespace-nowrap)`).first().evaluate((el: HTMLElement) => el.click());
    const navStart = Date.now();
    await page.waitForURL(`**${ARTICLE_PATH}`, { timeout: 30_000 });
    await page.locator("h1").first().waitFor({ timeout: 30_000 });
    console.log(`[desktop] homepage→article client nav: ${Date.now() - navStart}ms`);
    await page.waitForTimeout(1500);
    await report(page, "desktop article (client nav)");

    // article → a stable related-article link in the body content
    const related = page.locator("main a[href^='/article/']:not(.whitespace-nowrap)").nth(1);
    const relatedHref = await related.getAttribute("href");
    const nav2 = Date.now();
    await related.evaluate((el: HTMLElement) => el.click());
    await page.waitForURL(`**${relatedHref}`, { timeout: 30_000 });
    await page.locator("h1").first().waitFor({ timeout: 30_000 });
    console.log(`[desktop] article→related client nav: ${Date.now() - nav2}ms`);
    await page.waitForTimeout(1200);
    await report(page, "desktop related article");
  });

  test("mobile: article navigation at 390px", async ({ page }) => {
    await installMetrics(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/category/news`, { waitUntil: "load", timeout: 90_000 });
    await page.waitForTimeout(1000);
    await report(page, "mobile category");

    const link = page.locator("main a[href^='/article/']:not(.whitespace-nowrap)").first();
    const href = await link.getAttribute("href");
    const nav = Date.now();
    await link.evaluate((el: HTMLElement) => el.click());
    await page.waitForURL(`**${href}`, { timeout: 30_000 });
    await page.locator("h1").first().waitFor({ timeout: 30_000 });
    console.log(`[mobile] category→article client nav: ${Date.now() - nav}ms`);
    await page.waitForTimeout(1500);
    await report(page, "mobile article (client nav)");
  });
});

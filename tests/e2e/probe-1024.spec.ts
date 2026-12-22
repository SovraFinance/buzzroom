import { test } from "@playwright/test";

test("probe 1024 overflow — full dump", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("http://localhost:3000/about", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForTimeout(800);
  const report = await page.evaluate(() => {
    const lines: string[] = [];
    const doc = document.documentElement;
    lines.push(`doc scrollW=${doc.scrollWidth} clientW=${doc.clientWidth} bodyScrollW=${document.body.scrollWidth}`);
    const htmlStyle = getComputedStyle(doc);
    const bodyStyle = getComputedStyle(document.body);
    lines.push(`html overflow-x=${htmlStyle.overflowX} body overflow-x=${bodyStyle.overflowX}`);
    const all = Array.from(document.querySelectorAll<HTMLElement>("*"));
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.right > 1026) {
        const cls = (el.className || "").toString().slice(0, 80);
        lines.push(`RIGHT>1026 <${el.tagName.toLowerCase()} right=${Math.round(r.right)} w=${Math.round(r.width)} left=${Math.round(r.left)} cls="${cls}" text="${(el.textContent ?? "").trim().slice(0, 30)}"`);
      }
    }
    return lines;
  });
  for (const line of report) console.log(line);
});

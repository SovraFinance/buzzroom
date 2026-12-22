import { test } from "@playwright/test";

test("probe mobile overflows", async ({ page }) => {
  const cases: Array<[number, string]> = [
    [320, "/buzz-now"],
    [320, "/category/entertainment"],
    [320, "/article/inside-the-3-a-m-festival-rave-that-rewrote-this-summers-rulebook"],
    [320, "/microblog/pov-you-went-outside-this-weekend"],
    [320, "/search?q=music"],
    [390, "/buzz-now"],
    [390, "/article/inside-the-3-a-m-festival-rave-that-rewrote-this-summers-rulebook"],
  ];
  for (const [vp, path] of cases) {
    await page.setViewportSize({ width: vp, height: 800 });
    await page.goto(`http://localhost:3000${path}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.waitForTimeout(600);
    const report = await page.evaluate(() => {
      const doc = document.documentElement;
      const lines: string[] = [];
      lines.push(`doc scrollW=${doc.scrollWidth} clientW=${doc.clientWidth} path=${location.pathname}`);
      const all = Array.from(document.querySelectorAll<HTMLElement>("*"));
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.right > doc.clientWidth + 2) {
          const cls = (el.className || "").toString().slice(0, 90);
          lines.push(`  <${el.tagName.toLowerCase()} right=${Math.round(r.right)} w=${Math.round(r.width)} cls="${cls}" text="${(el.textContent ?? "").trim().slice(0, 24)}"`);
        }
      }
      return lines;
    });
    for (const line of report) console.log(line);
  }
});

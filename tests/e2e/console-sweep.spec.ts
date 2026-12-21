import { test } from "@playwright/test";

test("console error sweep on production", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 140));
  });
  page.on("pageerror", (err) => errors.push("PAGEERROR: " + String(err).slice(0, 140)));
  await page.goto("https://buzzroom-plum.vercel.app/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForTimeout(5000);
  console.log("HOMEPAGE title:", await page.title());
  console.log("HOMEPAGE console errors:", errors.length === 0 ? "NONE" : JSON.stringify(errors));

  const errors2: string[] = [];
  const page2 = await page.context().newPage();
  page2.on("console", (msg) => {
    if (msg.type() === "error") errors2.push(msg.text().slice(0, 140));
  });
  page2.on("pageerror", (err) => errors2.push("PAGEERROR: " + String(err).slice(0, 140)));
  await page2.goto("https://buzzroom-plum.vercel.app/article/inside-the-3-a-m-festival-rave-that-rewrote-this-summers-rulebook", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page2.waitForTimeout(4000);
  console.log("ARTICLE console errors:", errors2.length === 0 ? "NONE" : JSON.stringify(errors2));

  const errors3: string[] = [];
  const page3 = await page.context().newPage();
  page3.on("console", (msg) => {
    if (msg.type() === "error") errors3.push(msg.text().slice(0, 140));
  });
  page3.on("pageerror", (err) => errors3.push("PAGEERROR: " + String(err).slice(0, 140)));
  await page3.setViewportSize({ width: 390, height: 844 });
  await page3.goto("https://buzzroom-plum.vercel.app/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page3.waitForTimeout(4000);
  console.log("MOBILE console errors:", errors3.length === 0 ? "NONE" : JSON.stringify(errors3));
  await page.close();
  await page2.close();
  await page3.close();
});

import { test, expect } from "@playwright/test";

test("social modal YouTube journey on production", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text().slice(0, 140)); });
  page.on("pageerror", (err) => errors.push("PAGEERROR: " + String(err).slice(0, 140)));

  await page.goto("https://buzzroom-plum.vercel.app/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForTimeout(2500);
  // open the first YouTube card
  await page.locator("#social-buzz article button[aria-label^='Play']").first().click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("iframe[src*='youtube-nocookie.com/embed']")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("dialog").getByText("Open on YouTube")).toBeVisible();
  // close it
  await page.getByLabel("Close player").nth(1).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(1000);
  console.log("SOCIAL MODAL console errors:", errors.length === 0 ? "NONE" : JSON.stringify(errors));
  expect(errors.length, "no console errors during the social modal journey").toBe(0);
});

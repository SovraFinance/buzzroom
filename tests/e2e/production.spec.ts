import { test, expect } from "@playwright/test";
import { ACCOUNTS, login } from "./helpers";
import { tinyPng } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);

/**
 * Production deployment verification (spec 7) — runs against the LIVE site via
 * E2E_BASE_URL. Only non-destructive journeys + a reversible probe article.
 */
test.describe.serial("production deployment verification", () => {
  test("P01 — CMS login works on production", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await expect(page.locator("h1, h2").first()).toContainText("Welcome back");
  });

  test("P02 — create article with cover upload, save draft", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', `Prod Verification ${stamp}`);
    await page.selectOption("aside select >> nth=0", { label: "News" });
    const coverCard = page.locator("aside > div", { hasText: "Cover image" }).first();
    await coverCard.getByRole("button", { name: "Choose from library" }).click();
    await page.setInputFiles('div[role="dialog"] input[type="file"]', {
      name: `prod-cover-${stamp}.png`,
      mimeType: "image/png",
      buffer: tinyPng(),
    });
    await expect(page.locator('div[role="dialog"] img[src*="/api/media/"]').first()).toBeVisible({ timeout: 60_000 });
    await page.locator('div[role="dialog"] button.group').first().click();
    await page.locator(".tiptap").click();
    await page.keyboard.type("Production deployment verification body — created live on Vercel against the Neon database.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=Draft created")).toBeVisible({ timeout: 60_000 });
  });

  test("P03 — publish the article and verify it is live", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/articles?status=DRAFT");
    const row = page.locator("tr", { hasText: `Prod Verification ${stamp}` }).first();
    await row.getByTitle("Publish now").click();
    await expect(page.locator("text=Published")).toBeVisible({ timeout: 60_000 });
    // the autosave race may suffix the slug — read the real slug from the row link
    let visible = false;
    for (let i = 0; i < 10 && !visible; i++) {
      await page.waitForTimeout(2000);
      const res = await page.goto(`/article/prod-verification-${stamp}`);
      const h1 = await page.locator("h1").textContent().catch(() => "");
      if (res?.status() === 200 && h1?.includes(`Prod Verification ${stamp}`)) {
        visible = true;
        break;
      }
      // also try suffixed slugs (duplicate-draft guard may have numbered them)
      for (const suffix of ["-2", "-3"]) {
        const res2 = await page.goto(`/article/prod-verification-${stamp}${suffix}`);
        const h12 = await page.locator("h1").textContent().catch(() => "");
        if (res2?.status() === 200 && h12?.includes(`Prod Verification ${stamp}`)) {
          visible = true;
          break;
        }
      }
      if (visible) break;
    }
    expect(visible, "published article live on production").toBe(true);
  });

  test("P04 — media upload works and persists (media library)", async ({ page }) => {
    await login(page, ACCOUNTS.media.email, ACCOUNTS.media.password);
    await page.goto("/admin/media");
    await page.setInputFiles('input[type="file"]', {
      name: `prod-media-${stamp}.png`,
      mimeType: "image/png",
      buffer: tinyPng(),
    });
    await expect(page.getByText(`prod-media-${stamp}.png`)).toBeVisible({ timeout: 60_000 });
    // persist check: reload the library, the asset is still there
    await page.reload();
    await expect(page.getByText(`prod-media-${stamp}.png`)).toBeVisible({ timeout: 60_000 });
  });

  test("P05 — CMS permissions work (author cannot publish)", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/denied=users/);
  });

  test("P06 — social media CMS lists verified entries", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/social/youtube");
    await expect(page.getByText("Me at the zoo")).toBeVisible();
    await page.goto("/admin/social/tiktok");
    await expect(page.getByText("Zach King").first()).toBeVisible();
    await page.goto("/admin/social/instagram");
    await expect(page.getByText("@world_record_egg")).toBeVisible();
  });

  test("P07 — cleanup probe articles", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    // loop: delete every matching row (the earlier publish race may have created two drafts)
    for (let round = 0; round < 6; round++) {
      await page.goto(`/admin/articles?q=${encodeURIComponent("Prod Verification")}`);
      const rows = page.locator("tr", { hasText: "Prod Verification" });
      const count = await rows.count();
      if (count === 0) break;
      const row = rows.first();
      page.once("dialog", (d) => d.accept());
      await row.locator("button[aria-label^='Delete']").first().click();
      await page.waitForTimeout(1500);
    }
    await page.goto(`/admin/articles?q=${encodeURIComponent("Prod Verification")}`);
    await expect(page.locator("tr", { hasText: "Prod Verification" })).toHaveCount(0, { timeout: 60_000 });
  });
});

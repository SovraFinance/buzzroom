import { test, expect } from "@playwright/test";
import { BASE } from "./helpers";

test.describe("public website", () => {
  test("homepage renders hero, ticker, categories, latest, popular and newsletter", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h2, h1").filter({ hasText: "Featured Stories" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Sections", exact: true })).toBeVisible();
    await expect(page.locator("#newsletter")).toBeVisible();
    // breaking strip or ticker present
    const ticker = page.locator("text=Trending now");
    await expect(ticker.first()).toBeVisible();
    // popular list has numbered rows
    await expect(page.getByText("Popular this week").first()).toBeVisible();
    // footer
    await expect(page.getByText("Stories That Move The Internet.").first()).toBeVisible();
  });

  test("category page shows heading, description and grid", async ({ page }) => {
    await page.goto("/category/tech");
    await expect(page.locator("h1")).toHaveText(/Tech/i);
    await expect(page.getByRole("link", { name: /Home/i }).first()).toBeVisible();
    const cards = page.locator("article");
    await expect(cards.first()).toBeVisible();
  });

  test("article page renders full editorial layout", async ({ page }) => {
    await page.goto("/");
    // open the hero story
    await page.locator("article a[aria-label]").first().click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("#article-body")).toBeVisible();
    await expect(page.getByText("Share", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Written by")).toBeVisible();
  });

  test("search finds seeded content and supports empty state", async ({ page }) => {
    await page.goto("/search?q=festival");
    await expect(page.getByText(/result/i).first()).toBeVisible();
    await page.goto("/search?q=zzzzznotfound");
    await expect(page.getByText("Nothing found")).toBeVisible();
  });

  test("newsletter subscribe → duplicate handled gracefully", async ({ page }) => {
    await page.goto("/");
    await page.locator("#newsletter input[type=email]").fill("e2e-newsletter@demo.test");
    await page.locator("#newsletter form button[type=submit]").click();
    await expect(page.locator("#newsletter")).toContainText("on the list", { timeout: 20_000 });
    await page.goto("/search");
    // second attempt (same email) via footer? use homepage again
    await page.goto("/");
    await page.locator("#newsletter input[type=email]").fill("e2e-newsletter@demo.test");
    await page.locator("#newsletter form button[type=submit]").click();
    await expect(page.locator("#newsletter")).toContainText("already subscribed", { timeout: 20_000 });
  });

  test("contact form submits successfully", async ({ page }) => {
    await page.goto("/contact");
    await page.fill('input[name="name"]', "E2E Tester");
    await page.fill('input[name="email"]', "e2e-contact@demo.test");
    await page.fill('input[name="subject"]', "Automated verification");
    await page.fill('textarea[name="message"]', "This message was submitted by the BUZZROOM E2E suite.");
    await page.click('form button[type="submit"]');
    await expect(page.getByText("Message sent")).toBeVisible({ timeout: 20_000 });
  });

  test("tag and author pages render", async ({ page }) => {
    await page.goto("/tag/ai");
    await expect(page.locator("h1")).toContainText(/#ai/i);
    await page.goto("/authors/maya-reyes");
    await expect(page.locator("h1")).toContainText("Maya Reyes");
  });

  test("RSS and sitemap are served", async ({ request }) => {
    const rss = await request.get(`${BASE}/rss.xml`);
    expect(rss.status()).toBe(200);
    expect(await rss.text()).toContain("<rss");
    const sitemap = await request.get(`${BASE}/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });

  test("draft articles are never publicly accessible", async ({ page }) => {
    const res = await page.goto("/article/draft-quitting-your-feed");
    expect(res?.status()).toBe(404);
  });

  test("mobile viewport renders the homepage like a modern publication", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator("h1, h2").filter({ hasText: "Featured Stories" })).toBeVisible();
    // mobile menu opens with category chips
    await page.getByLabel("Toggle menu").click();
    await expect(page.getByRole("navigation", { name: "Sections mobile" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Sections mobile" }).locator("a")).not.toHaveCount(0);
  });

  test("dark theme toggle applies the dark palette", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Toggle dark mode").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByLabel("Toggle dark mode").click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });
});

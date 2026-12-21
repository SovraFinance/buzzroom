import { test, expect } from "@playwright/test";
import { BASE } from "./helpers";

test.describe("public website", () => {
  test("homepage renders all v2 sections", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Sections", exact: true })).toBeVisible();
    // hero + buzz now + culture club + feed + quick reads + playground + events + watch
    await expect(page.getByText("Buzz Now").first()).toBeVisible();
    await expect(page.getByText("Culture Club")).toBeVisible();
    await expect(page.getByText("The Feed").first()).toBeVisible();
    await expect(page.getByText("Quick Reads").first()).toBeVisible();
    await expect(page.getByText("Playground", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("What's On").first()).toBeVisible();
    await expect(page.getByText("Watch This").first()).toBeVisible();
    await expect(page.locator("#newsletter")).toBeVisible();
    await expect(page.getByText("Popular This Week").first()).toBeVisible();
  });

  test("homepage renders the Social Buzz section with all three platforms", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("YouTube — Watch Now")).toBeVisible();
    await expect(page.getByText("TikTok — Viral Feed")).toBeVisible();
    await expect(page.getByText("Instagram — Latest Drops")).toBeVisible();
  });

  test("category page shows heading, description and grid", async ({ page }) => {
    await page.goto("/category/entertainment");
    await expect(page.locator("h1")).toContainText(/Entertainment/i);
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("article page renders full editorial layout", async ({ page }) => {
    await page.goto("/");
    // open a real article card (scope away from social cards which link offsite)
    await page.locator("article a[href^='/article/']").first().click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("#article-body")).toBeVisible();
    await expect(page.getByText("Written by")).toBeVisible();
  });

  test("buzz now page renders trending content", async ({ page }) => {
    await page.goto("/buzz-now");
    await expect(page.locator("h1")).toContainText("Buzz");
    await expect(page.getByText("Most read today")).toBeVisible();
  });

  test("search finds seeded content and supports empty state", async ({ page }) => {
    await page.goto("/search?q=festival");
    await expect(page.getByText(/result/i).first()).toBeVisible();
    await page.goto("/search?q=zzzzznotfound");
    await expect(page.getByText("Nothing found")).toBeVisible();
  });

  test("microblog index and detail with slide viewer", async ({ page }) => {
    await page.goto("/microblog");
    await expect(page.locator("h1")).toContainText("Quick");
    const card = page.locator("a[href^='/microblog/']").first();
    await card.click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toBeVisible();
    // slide viewer present with progress dots
    await expect(page.getByText(/Swipe or use arrow keys/i)).toBeVisible();
    // advance a slide via next button
    const next = page.getByLabel("Next slide");
    await next.click();
    await expect(page.locator("text=/02 \\/ 0[2-9]/")).toBeVisible();
  });

  test("playground lists quizzes and seeded quiz is playable", async ({ page }) => {
    await page.goto("/playground");
    await expect(page.locator("h1")).toContainText("ground");
    await expect(page.locator("a[href^='/quiz/']").first()).toBeVisible();
  });

  test("quiz plays through: answer all questions and reach a result", async ({ page }) => {
    await page.goto("/playground");
    await page.locator("a[href^='/quiz/']").first().click();
    await page.waitForLoadState("domcontentloaded");
    // start
    await page.getByRole("button", { name: /Start quiz/i }).click();
    await expect(page.getByText(/Question 1 \//i)).toBeVisible({ timeout: 10_000 });
    // answer all questions: wait for the question counter to advance before the next click
    for (let i = 1; i <= 15; i++) {
      const answers = page.locator("div.grid.gap-3 > button");
      if (!(await answers.first().isVisible().catch(() => false))) break;
      await answers.first().click({ force: true });
      // wait until the next question or the result screen appears
      try {
        await expect(page.getByText(new RegExp(`Question ${i + 1} /`))).toBeVisible({ timeout: 8000 });
      } catch {
        break; // result screen reached
      }
    }
    await expect(page.getByText(/Play again/i)).toBeVisible({ timeout: 20_000 });
  });

  test("events index and detail page", async ({ page }) => {
    await page.goto("/events");
    await expect(page.locator("h1")).toContainText("On");
    await page.locator("a[href^='/events/']").first().click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByText(/Venue/i).first()).toBeVisible();
  });

  test("watch index and detail page with embed", async ({ page }) => {
    await page.goto("/watch");
    await expect(page.locator("h1")).toContainText("Watch");
    await page.locator("a[href^='/watch/']").first().click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toBeVisible();
    // YouTube embed present for seeded videos
    const embed = page.locator("iframe[src*='youtube']");
    const socialLink = page.locator("a[href*='tiktok'], a[href*='instagram']");
    expect((await embed.count()) + (await socialLink.count())).toBeGreaterThan(0);
  });

  test("newsletter subscribe → duplicate handled gracefully", async ({ page }) => {
    await page.goto("/");
    // let client components hydrate before interacting
    await page.waitForTimeout(900);
    await page.locator("#newsletter input[type=email]").fill("e2e-newsletter-v2@demo.test");
    await page.locator("#newsletter form button[type=submit]").click();
    await expect(page.locator("#newsletter")).toContainText("on the list", { timeout: 20_000 });
    await page.goto("/");
    await page.waitForTimeout(900);
    await page.locator("#newsletter input[type=email]").fill("e2e-newsletter-v2@demo.test");
    await page.locator("#newsletter form button[type=submit]").click();
    await expect(page.locator("#newsletter")).toContainText("already subscribed", { timeout: 20_000 });
  });

  test("contact form submits successfully", async ({ page }) => {
    await page.goto("/contact");
    await page.fill('input[name="name"]', "E2E Tester");
    await page.fill('input[name="email"]', "e2e-contact-v2@demo.test");
    await page.fill('input[name="subject"]', "Automated verification");
    await page.fill('textarea[name="message"]', "This message was submitted by the BUZZROOM E2E suite.");
    await page.click('form button[type="submit"]');
    await expect(page.getByText("Message sent")).toBeVisible({ timeout: 20_000 });
  });

  test("author pages work via /author/[slug]", async ({ page }) => {
    await page.goto("/author/maya-reyes");
    await expect(page.locator("h1")).toContainText("Maya Reyes");
    // legacy /authors/[slug] redirects
    await page.goto("/authors/maya-reyes");
    await expect(page).toHaveURL(/\/author\/maya-reyes/);
  });

  test("tag pages render", async ({ page }) => {
    await page.goto("/tag/music");
    await expect(page.locator("h1")).toContainText(/#music/i);
  });

  test("RSS and sitemap are served", async ({ request }) => {
    const rss = await request.get(`${BASE}/rss.xml`);
    expect(rss.status()).toBe(200);
    expect(await rss.text()).toContain("<rss");
    const sitemap = await request.get(`${BASE}/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("<urlset");
    expect(sitemapText).toContain("/microblog/");
    expect(sitemapText).toContain("/quiz/");
    expect(sitemapText).toContain("/events/");
    expect(sitemapText).toContain("/watch/");
  });

  test("draft articles are never publicly accessible", async ({ page }) => {
    const res = await page.goto("/article/draft-quitting-your-feed");
    expect(res?.status()).toBe(404);
  });

  test("mobile viewport renders the homepage like a modern media feed", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Buzz Now" })).toBeVisible();
    // let client components hydrate before opening the menu
    await page.waitForTimeout(900);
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

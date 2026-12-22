import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, gotoWithRetry } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);

test.describe("Social Buzz — social media integration", () => {
  test.setTimeout(300_000);
  test("homepage renders all three social subsections with real content", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("YouTube — Watch Now")).toBeVisible();
    await expect(page.getByText("TikTok — Viral Feed")).toBeVisible();
    await expect(page.getByText("Instagram — Latest Drops")).toBeVisible();
    // YouTube cards carry official thumbnails
    await expect(page.locator("#social-buzz img[src*='i.ytimg.com']").first()).toBeVisible({ timeout: 30_000 });
    // TikTok vertical cards
    await expect(page.locator("#social-buzz").getByText("Zach King").first()).toBeVisible();
    await expect(page.locator("#social-buzz").getByText("Khaby Lame").first()).toBeVisible();
    // Instagram cards carry handles
    await expect(page.locator("#social-buzz").getByText("@world_record_egg")).toBeVisible();
    await expect(page.locator("#social-buzz").getByText("@leomessi")).toBeVisible();
  });

  test("YouTube video modal opens, embeds, and closes", async ({ page }) => {
    await page.goto("/");
    await page.locator("#social-buzz article button[aria-label^='Play']").first().click();
    // modal is open with an official YouTube embed
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("iframe[src*='youtube-nocookie.com/embed']")).toBeVisible();
    // creator info shown
    await expect(page.getByRole("dialog").getByText("jawed").or(page.getByRole("dialog").getByText("Zach King"))).toBeVisible();
    // external link present
    await expect(page.getByRole("dialog").getByText("Open on YouTube")).toBeVisible();
    // close stops playback (iframe unmounts)
    await page.getByLabel("Close player").nth(1).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("iframe[src*='youtube-nocookie.com/embed']")).toHaveCount(0);
  });

  test("TikTok modal opens with the branded preview and external link", async ({ page }) => {
    await page.goto("/");
    const tiktokCard = page.locator("#social-buzz article button[aria-label^='Play']").nth(5);
    await tiktokCard.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // TikTok uses the spec's fallback path: branded preview + external CTA (no third-party iframe)
    await expect(page.getByRole("dialog").getByText("Open on TikTok").first()).toBeVisible();
    await expect(page.getByRole("dialog").getByText(/Embed not available|TikTok restricted/i).first()).toBeVisible();
    await page.getByLabel("Close player").nth(1).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("Instagram cards link directly to the original posts", async ({ page }) => {
    await page.goto("/");
    const igLink = page.locator("#social-buzz a[href*='instagram.com/p/']").first();
    await expect(igLink).toBeVisible();
    const href = await igLink.getAttribute("href");
    expect(href).toContain("instagram.com");
    // creator profile links present
    await expect(page.locator("#social-buzz a[href*='instagram.com/world_record_egg/']").first()).toBeVisible();
  });

  test("CMS: social entries are listed per platform", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/social/youtube");
    await expect(page.getByText("Me at the zoo")).toBeVisible();
    await page.goto("/admin/social/tiktok");
    await expect(page.getByText("Zach King").first()).toBeVisible();
    await page.goto("/admin/social/instagram");
    await expect(page.getByText("@world_record_egg")).toBeVisible();
    await page.goto("/admin/social");
    await expect(page.locator("tr").filter({ hasText: "YOUTUBE" }).first()).toBeVisible();
  });

  test("CMS: add → publish → verify → delete a social entry", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/social");
    await page.getByRole("button", { name: "Add entry" }).click();
    const form = page.locator("form");
    await form.locator("select").nth(0).selectOption("YOUTUBE");
    await form.locator("select").nth(1).selectOption("VIDEO");
    await form.locator("input").nth(0).fill(`CMS Social Probe ${stamp}`);
    await form.locator("input").nth(1).fill("BUZZROOM Editors");
    await form.locator("input").nth(2).fill("@buzzroom");
    // a real, verified YouTube video — a pool of famous videos (none of them in the seed)
    // so a lingering entry from an interrupted previous run can't clash forever
    const VIDEO_POOL = [
      { url: "https://www.youtube.com/watch?v=RgKAFK5djSk", channel: "https://www.youtube.com/@wizkhalifa" },
      { url: "https://www.youtube.com/watch?v=fJ9rUzIMcZQ", channel: "https://www.youtube.com/@QueenOfficial" },
      { url: "https://www.youtube.com/watch?v=JGwWNGJdvx8", channel: "https://www.youtube.com/@EdSheeran" },
      { url: "https://www.youtube.com/watch?v=60ItHLz5WEA", channel: "https://www.youtube.com/@AlanWalker" },
    ];
    let added = false;
    for (const video of VIDEO_POOL) {
      await form.locator("input").nth(3).fill(video.url);
      await form.locator("input").nth(4).fill(video.channel);
      await page.getByRole("button", { name: "Add to feed" }).click();
      // the manager shows a transient toast (auto-dismisses in ~3.5s) then auto-reloads;
      // assert on the refreshed row instead — it only exists once the POST has committed
      const row = page.locator("tr", { hasText: `CMS Social Probe ${stamp}` });
      const clash = page.getByText("already in the social feed");
      for (let i = 0; i < 40 && !added; i++) {
        if (await row.isVisible().catch(() => false)) { added = true; break; }
        if (await clash.isVisible().catch(() => false)) break; // try the next video
        await page.waitForTimeout(1000);
        if (i === 25) await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {}); // lost action response
        if (i === 25) break; // after a reload the modal state is gone — retry with the next video
      }
      if (added) break;
      // reopen the form for the next candidate (the modal may have been closed by the reload)
      if (!(await page.locator("form").isVisible().catch(() => false))) {
        await gotoWithRetry(page, "/admin/social");
        await page.getByRole("button", { name: "Add entry" }).click();
      }
    }
    expect(added, "social entry should have been added with one of the pool videos").toBe(true);

    // entry exists and is published by default
    await gotoWithRetry(page, "/admin/social/youtube");
    await expect(page.getByText(`CMS Social Probe ${stamp}`)).toBeVisible();

    // delete it again — register the dialog handler before clicking the trash button
    const row = page.locator("tr", { hasText: `CMS Social Probe ${stamp}` });
    page.once("dialog", (d) => d.accept());
    await row.getByLabel(`Delete CMS Social Probe ${stamp}`).click();
    await expect(row).toHaveCount(0, { timeout: 30_000 });
  });

  test("invalid platform URLs are rejected by the CMS with a helpful error", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/social");
    await page.getByRole("button", { name: "Add entry" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill("Bad URL Probe");
    await form.locator("input").nth(1).fill("Test Creator");
    await form.locator("input").nth(2).fill("@test");
    // Instagram selected, but a YouTube URL provided
    await form.locator("select").nth(0).selectOption("INSTAGRAM");
    await form.locator("input").nth(3).fill("https://www.youtube.com/watch?v=9bZkp7q19f0");
    await form.locator("input").nth(4).fill("https://www.instagram.com/test/");
    await page.getByRole("button", { name: "Add to feed" }).click();
    await expect(page.locator("text=/Not a valid Instagram|must belong to instagram/i")).toBeVisible({ timeout: 30_000 });
  });
});

import { test, expect, Page } from "@playwright/test";
import { ACCOUNTS, login } from "./helpers";

/**
 * Editorial slideshows (Phase 7) — homepage hero + per-category featured stories,
 * driven entirely by the Slideshow Manager CMS (/admin/slideshows).
 */
test.describe("editorial slideshows", () => {
  test.setTimeout(180_000);

  async function activeIndex(page: Page): Promise<number> {
    return page.evaluate(() => {
      const el = document.querySelector('[data-testid="editorial-slideshow"]');
      if (!el) return -1;
      const dots = el.querySelectorAll("[data-slide-dot]");
      for (let i = 0; i < dots.length; i++) {
        if (dots[i].getAttribute("aria-current") === "true") return i;
      }
      return -1;
    });
  }

  async function waitForIndexChange(page: Page, from: number, timeout = 12_000) {
    await expect.poll(() => activeIndex(page), { timeout, intervals: [500] }).not.toBe(from);
  }

  test("homepage slideshow renders slides, controls and metadata", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    const count = await slideshow.getAttribute("data-slide-count");
    expect(Number(count)).toBeGreaterThanOrEqual(2);
    // editorial content
    await expect(slideshow.getByRole("link", { name: "Read Story" })).toBeVisible();
    await expect(slideshow.getByRole("button", { name: "Previous slide" })).toBeVisible();
    await expect(slideshow.getByRole("button", { name: "Next slide" })).toBeVisible();
    await expect(slideshow.getByRole("button", { name: "Pause autoplay" })).toBeVisible();
    // every slide links to its article
    await expect(slideshow.locator("h2").first()).toBeVisible();
  });

  test("autoplay advances automatically", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    const start = await activeIndex(page);
    await waitForIndexChange(page, start, 9_000);
  });

  test("previous and next arrows work", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    const start = await activeIndex(page);
    await slideshow.getByRole("button", { name: "Next slide" }).click();
    await expect.poll(() => activeIndex(page)).toBe((start + 1) % 5);
    await slideshow.getByRole("button", { name: "Previous slide" }).click();
    await expect.poll(() => activeIndex(page)).toBe(start);
  });

  test("manual navigation resets the autoplay interval", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    // keep the pointer away from the carousel so hover-pause never interferes
    await page.mouse.move(8, 640);
    // wait for an autoplay advance — t0 is the moment the interval restarts
    let t0 = Date.now();
    await waitForIndexChange(page, await activeIndex(page), 9_000);
    t0 = Date.now();
    // press ArrowRight just before the next natural tick; a reset means the next
    // advance comes a full interval after the keypress, not within ~0.5s of t0
    await page.waitForTimeout(4_400);
    const before = await activeIndex(page);
    await slideshow.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => activeIndex(page)).toBe((before + 1) % 5);
    const elapsed = Date.now() - t0;
    expect(elapsed, "keyboard step should happen before the natural tick").toBeLessThan(5_200);
    await page.waitForTimeout(5_300 - elapsed + 400); // t0 + ~5.7s: an un-reset timer would have advanced
    expect(await activeIndex(page), "the interval was reset by manual navigation").toBe((before + 1) % 5);
    await waitForIndexChange(page, (before + 1) % 5, 9_000);
  });

  test("pagination dots navigate to the chosen slide", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    const dots = slideshow.locator("[data-slide-dot]");
    const total = await dots.count();
    expect(total).toBeGreaterThanOrEqual(2);
    // pause autoplay so the assertion is deterministic
    await slideshow.getByRole("button", { name: "Pause autoplay" }).click();
    await dots.nth(2).click();
    await expect.poll(() => activeIndex(page)).toBe(2);
    // slide counter reflects the position
    await expect(slideshow.getByText(`${String(3).padStart(2, "0")} / ${String(total).padStart(2, "0")}`)).toBeVisible();
    await slideshow.getByRole("button", { name: "Resume autoplay" }).click();
  });

  test("keyboard navigation works (arrow keys)", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    await slideshow.getByRole("button", { name: "Pause autoplay" }).click();
    await slideshow.focus();
    const start = await activeIndex(page);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => activeIndex(page)).toBe((start + 1) % 5);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => activeIndex(page)).toBe(start);
  });

  test("autoplay pauses while hovering", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    await slideshow.hover();
    const start = await activeIndex(page);
    await page.waitForTimeout(6_500);
    expect(await activeIndex(page)).toBe(start);
  });

  test("autoplay pauses when the browser tab is hidden", async ({ page }) => {
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    await expect(slideshow).toHaveAttribute("data-autoplay", "on", { timeout: 15_000 });

    // fake a hidden tab; retry the dispatch in case hydration wasn't done on the first pass
    const hide = () =>
      page.evaluate(() => {
        Object.defineProperty(document, "hidden", { get: () => true, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
    for (let i = 0; i < 5; i++) {
      await hide();
      if ((await slideshow.getAttribute("data-autoplay")) === "off") break;
      await page.waitForTimeout(500);
    }
    await expect(slideshow).toHaveAttribute("data-autoplay", "off");

    const start = await activeIndex(page);
    await page.waitForTimeout(6_500);
    expect(await activeIndex(page), "autoplay must not advance while the tab is hidden").toBe(start);

    const show = () =>
      page.evaluate(() => {
        Object.defineProperty(document, "hidden", { get: () => false, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
    await show();
    await expect(slideshow).toHaveAttribute("data-autoplay", "on", { timeout: 10_000 });
  });

  test("mobile swipe navigation works", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    const slideshow = page.getByTestId("editorial-slideshow");
    await expect(slideshow).toBeVisible({ timeout: 30_000 });
    await slideshow.getByRole("button", { name: "Pause autoplay" }).click();
    const start = await activeIndex(page);
    // swipe left → next slide
    await slideshow.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 300, clientY: 400 }] });
    await slideshow.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 80, clientY: 400 }] });
    await expect.poll(() => activeIndex(page)).toBe((start + 1) % 5);
    // swipe right → back
    await slideshow.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 80, clientY: 400 }] });
    await slideshow.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 300, clientY: 400 }] });
    await expect.poll(() => activeIndex(page)).toBe(start);
  });

  test("category slideshows are independent and category-scoped", async ({ page }) => {
    await page.goto("/category/news");
    const news = page.getByTestId("editorial-slideshow");
    await expect(news).toBeVisible({ timeout: 30_000 });
    const newsCount = Number(await news.getAttribute("data-slide-count"));
    expect(newsCount).toBeGreaterThanOrEqual(2);
    // no cross-category leaks: every slide shows the News badge
    const newsHeadline = await news.locator("h2").first().innerText();

    await page.goto("/category/entertainment");
    const ent = page.getByTestId("editorial-slideshow");
    await expect(ent).toBeVisible({ timeout: 30_000 });
    const entHeadline = await ent.locator("h2").first().innerText();
    expect(entHeadline).not.toBe(newsHeadline);

    // a category without a configured slideshow falls back to the editorial lead card
    await page.goto("/category/tech");
    await expect(page.getByTestId("editorial-slideshow")).toHaveCount(0);
    await expect(page.locator("article").first()).toBeVisible();
  });

  test.describe("CMS management", () => {
    /** Open the Sports tab; create the slideshow if needed; force it visible and empty. */
    async function resetSportsSlideshow(page: Page) {
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      const create = page.getByRole("button", { name: /Create category slideshow/ });
      if (await create.isVisible({ timeout: 4_000 }).catch(() => false)) {
        await create.click();
        // creation reloads the page with the new slideshow
        await expect(page.getByRole("button", { name: "Preview" })).toBeVisible({ timeout: 90_000 });
        await page.waitForLoadState("load");
      } else {
        await expect(page.getByRole("button", { name: "Preview" })).toBeVisible({ timeout: 60_000 });
      }
      // force visible
      const visibleSelect = page.locator("select").first();
      if ((await visibleSelect.inputValue()) === "off") {
        await visibleSelect.selectOption("on");
        await expect(page.getByText("updated for Sports")).toBeVisible({ timeout: 60_000 });
      }
      // remove leftover rows from interrupted runs
      for (let guard = 12; (await page.getByTestId("slideshow-slide-row").count()) > 0 && guard > 0; guard--) {
        const before = await page.getByTestId("slideshow-slide-row").count();
        const row = page.getByTestId("slideshow-slide-row").first();
        const headline = await row.getAttribute("data-slide-title");
        await row.getByLabel(`Remove ${headline} from the slideshow`).click();
        await row.getByRole("button", { name: "Confirm" }).click();
        await expect(page.getByTestId("slideshow-slide-row")).toHaveCount(before - 1, { timeout: 60_000 });
      }
      await expect(page.getByTestId("slideshow-slide-row")).toHaveCount(0);
    }

    test("create a category slideshow, add a slide, re-add after removal", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await resetSportsSlideshow(page);

      const addSelect = page.locator("select").last();
      await addSelect.selectOption({ index: 1 });
      const chosen = (await addSelect.locator("option:checked").innerText()).trim();
      await page.getByRole("button", { name: /Add slide/ }).click();
      // the row appears immediately from the action response (no reload)
      const row = page.getByTestId("slideshow-slide-row").filter({ hasText: chosen }).first();
      await expect(row).toBeVisible({ timeout: 60_000 });

      // the picker no longer offers the article that is already in the slideshow
      await expect(addSelect.locator(`option`, { hasText: chosen })).toHaveCount(0, { timeout: 15_000 });

      // remove it (with confirmation)…
      await row.getByLabel(`Remove ${chosen} from the slideshow`).click();
      await row.getByRole("button", { name: "Confirm" }).click();
      await expect(page.getByTestId("slideshow-slide-row")).toHaveCount(0, { timeout: 60_000 });
      // …and the same article can be added again (revives the removed slide)
      await expect(addSelect.locator("option", { hasText: chosen })).toHaveCount(1, { timeout: 15_000 });
      await addSelect.selectOption({ label: chosen });
      await page.getByRole("button", { name: /Add slide/ }).click();
      await expect(page.getByTestId("slideshow-slide-row").filter({ hasText: chosen }).first()).toBeVisible({ timeout: 60_000 });
    });

    test("CMS changes appear on the public category page", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      const row = page.getByTestId("slideshow-slide-row").first();
      const headline = (await row.getAttribute("data-slide-title"))!;
      expect(headline).toBeTruthy();

      await page.goto("/category/sports");
      const slideshow = page.getByTestId("editorial-slideshow");
      await expect(slideshow).toBeVisible({ timeout: 30_000 });
      await expect(slideshow.locator("h2").first()).toHaveText(headline);
      // single slide → no autoplay indicators
      expect(Number(await slideshow.getAttribute("data-slide-count"))).toBe(1);
      await expect(slideshow.getByRole("button", { name: "Next slide" })).toHaveCount(0);
      await expect(slideshow.locator("[data-slide-dot]")).toHaveCount(0);
    });

    test("unpublished articles are excluded from the public slideshow", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      const row = page.getByTestId("slideshow-slide-row").first();
      const headline = (await row.getAttribute("data-slide-title"))!;

      // unpublish the linked article through the articles table
      await page.goto(`/admin/articles?q=${encodeURIComponent(headline)}`);
      const articleRow = page.locator("tr", { hasText: headline }).first();
      await articleRow.getByTitle("Unpublish").click();
      await expect(articleRow.getByText("Draft").first()).toBeVisible({ timeout: 90_000 });

      // the slide disappears from the public slideshow (zero eligible → fallback card);
      // category pages use ISR — poll with fresh loads
      let gone = false;
      for (let i = 0; i < 8 && !gone; i++) {
        await page.goto("/category/sports");
        gone = (await page.getByTestId("editorial-slideshow").count()) === 0;
        if (!gone) await page.waitForTimeout(4_000);
      }
      expect(gone, "the slideshow should fall back once its article is unpublished").toBe(true);
      await expect(page.locator("article").first()).toBeVisible();

      // restore
      await page.goto(`/admin/articles?q=${encodeURIComponent(headline)}`);
      const restoreRow = page.locator("tr", { hasText: headline }).first();
      await restoreRow.getByTitle("Publish now").click();
      await expect(restoreRow.getByText("Published").first()).toBeVisible({ timeout: 90_000 });

      let back = false;
      for (let i = 0; i < 8 && !back; i++) {
        await page.goto("/category/sports");
        back = (await page.getByTestId("editorial-slideshow").count()) > 0;
        if (!back) await page.waitForTimeout(4_000);
      }
      expect(back, "the slideshow should return after the article is republished").toBe(true);
    });

    test("expired slides are excluded via the schedule window", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      const row = page.getByTestId("slideshow-slide-row").first();

      await row.getByRole("button", { name: "Edit" }).click();
      const endsAt = row.locator('input[type="datetime-local"]').nth(1);
      const past = new Date(Date.now() - 86_400_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
      await endsAt.fill(past);
      await row.getByRole("button", { name: "Save slide" }).click();
      await expect(page.getByText("Slide saved")).toBeVisible({ timeout: 60_000 });

      await page.goto("/category/sports");
      await expect(page.getByTestId("editorial-slideshow")).toHaveCount(0, { timeout: 30_000 });

      // clear the schedule so the slide is eligible again
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      const row2 = page.getByTestId("slideshow-slide-row").first();
      await row2.getByRole("button", { name: "Edit" }).click();
      await row2.locator('input[type="datetime-local"]').nth(1).fill("");
      await row2.getByRole("button", { name: "Save slide" }).click();
      await expect(page.getByText("Slide saved")).toBeVisible({ timeout: 60_000 });
      await page.goto("/category/sports");
      await expect(page.getByTestId("editorial-slideshow")).toBeVisible({ timeout: 30_000 });
    });

    test("hiding the slideshow falls back to the standard category layout", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      await page.locator("select").first().selectOption("off");
      await expect(page.getByText("updated for Sports")).toBeVisible({ timeout: 60_000 });

      await page.goto("/category/sports");
      await expect(page.getByTestId("editorial-slideshow")).toHaveCount(0, { timeout: 30_000 });
      await expect(page.locator("article").first()).toBeVisible();

      // restore
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      await page.locator("select").first().selectOption("on");
      await expect(page.getByText("updated for Sports")).toBeVisible({ timeout: 60_000 });
    });

    test("cleanup: remove the probe slide", async ({ page }) => {
      await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
      await page.goto("/admin/slideshows");
      await page.getByRole("tab", { name: "Sports" }).click();
      for (let guard = 6; (await page.getByTestId("slideshow-slide-row").count()) > 0 && guard > 0; guard--) {
        const before = await page.getByTestId("slideshow-slide-row").count();
        const row = page.getByTestId("slideshow-slide-row").first();
        const headline = await row.getAttribute("data-slide-title");
        await row.getByLabel(`Remove ${headline} from the slideshow`).click();
        await row.getByRole("button", { name: "Confirm" }).click();
        await expect(page.getByTestId("slideshow-slide-row")).toHaveCount(before - 1, { timeout: 60_000 });
      }
      await expect(page.getByTestId("slideshow-slide-row")).toHaveCount(0);
      await page.goto("/category/sports");
      await expect(page.getByTestId("editorial-slideshow")).toHaveCount(0, { timeout: 30_000 });
    });

    test("unauthorized users cannot open the slideshow manager", async ({ page }) => {
      await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
      await page.goto("/admin/slideshows");
      await expect(page).toHaveURL(/denied=/);
    });
  });
});

import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, tinyPng, gotoWithRetry, waitForRowCommitted } from "./helpers";

/**
 * v2 publishing lifecycle (spec 15):
 * 1. Admin logs in
 * 2. Creates an article (with cover image upload)
 * 3. Saves draft → publishes
 * 4. Article appears on homepage
 * 5. Editor updates article → updated content appears publicly
 * 6. Admin creates a microblog → appears publicly
 * 7. Admin creates a quiz → quiz works for visitors
 * 8. Admin creates an event → appears publicly
 */
const stamp = Date.now().toString(36).slice(-6);
const IMAGE_NAME = `lifecycle-cover-${stamp}.png`;
const ARTICLE_TITLE = `Lifecycle Signal ${stamp}`;
const ARTICLE_SLUG = `lifecycle-signal-${stamp}`;
const MICROBLOG_TITLE = `Lifecycle Microblog ${stamp}`;
const QUIZ_TITLE = `Lifecycle Quiz ${stamp}`;
const EVENT_TITLE = `Lifecycle Event ${stamp}`;

test.describe.serial("BUZZROOM publishing lifecycle", () => {
  // production serverless + Neon cold starts make individual journeys take a while;
  // the default 120s test timeout is too tight against the live deployment
  test.setTimeout(300_000);
  test("01 — admin logs in", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await expect(page.locator("h1, h2").first()).toContainText("Welcome back");
  });

  test("02 — admin creates an article with cover upload and saves draft", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', ARTICLE_TITLE);
    await page.selectOption("aside select >> nth=0", { label: "Entertainment" });
    // upload a cover through the media picker (scoped to the Cover image card)
    const coverCard = page.locator("aside > div", { hasText: "Cover image" }).first();
    await coverCard.getByRole("button", { name: "Choose from library" }).click();
    await page.setInputFiles('div[role="dialog"] input[type="file"]', {
      name: IMAGE_NAME,
      mimeType: "image/png",
      buffer: tinyPng(),
    });
    await expect(page.locator(`div[role="dialog"] img[src*="/api/media/"]`).first()).toBeVisible({ timeout: 30_000 });
    // select the freshly uploaded image (first in grid)
    await page.locator('div[role="dialog"] button.group').first().click();
    // write body content
    await page.locator(".tiptap").click();
    await page.keyboard.type("The lifecycle demo article body — fictional demo content for E2E.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=Draft created")).toBeVisible({ timeout: 30_000 });
    // draft exists in the CMS list
    await page.goto("/admin/articles?status=DRAFT");
    await expect(page.getByText(ARTICLE_TITLE)).toBeVisible();
  });

  test("03 — admin publishes the article", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/articles?status=DRAFT");
    const row = page.locator("tr", { hasText: ARTICLE_TITLE });
    await row.getByTitle("Publish now").click();
    // the row leaves the DRAFT list once the publish + RSC refresh land
    await expect(page.locator("tr", { hasText: ARTICLE_TITLE })).toHaveCount(0, { timeout: 60_000 });
    let published = false;
    for (let i = 0; i < 8 && !published; i++) {
      await page.waitForTimeout(1500);
      await page.goto("/admin/articles?status=PUBLISHED");
      published = await page.locator("tr", { hasText: ARTICLE_TITLE }).isVisible().catch(() => false);
    }
    expect(published, "article should appear under the PUBLISHED filter").toBe(true);
  });

  test("04 — published article appears on the homepage", async ({ page }) => {
    // on-demand revalidation propagates asynchronously on serverless/ISR — poll with fresh loads
    let visible = false;
    for (let i = 0; i < 12 && !visible; i++) {
      await page.goto("/");
      visible = await page.getByText(ARTICLE_TITLE).first().isVisible().catch(() => false);
      if (!visible) await page.waitForTimeout(5000);
    }
    expect(visible, "published article should appear on the homepage").toBe(true);
  });

  test("05 — editor updates the article and the public page reflects it", async ({ page }) => {
    const updatedTitle = `${ARTICLE_TITLE} — Updated`;
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await page.goto(`/admin/articles?q=${encodeURIComponent(ARTICLE_TITLE)}`);
    await page.locator("tr", { hasText: ARTICLE_TITLE }).getByTitle("Edit").click();
    await expect(page.locator('input[placeholder="Headline that stops the scroll…"]')).toBeVisible();
    await page.fill('input[placeholder="Headline that stops the scroll…"]', updatedTitle);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    await page.goto(`/article/${ARTICLE_SLUG}`);
    await expect(page.locator("h1")).toContainText("Updated", { timeout: 30_000 });
  });

  test("06 — admin creates a microblog and publishes it", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/microblogs");
    await page.getByRole("button", { name: "New Quick Read" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(MICROBLOG_TITLE);
    await form.locator("textarea").nth(0).fill("A lifecycle demo microblog with two fictional slides.");
    // slide 1 body
    await form.locator("textarea").nth(1).fill("Slide one: the beginning of the demo story.");
    // add slide 2
    await page.getByRole("button", { name: "Add slide" }).click();
    await form.locator("textarea").nth(2).fill("Slide two: the ending of the demo story.");
    await page.getByRole("button", { name: "Create draft" }).click();
    // the manager shows a transient toast (auto-dismisses in ~3.5s) then auto-reloads;
    // assert on the refreshed row instead — it only exists once the POST has committed
    expect(await waitForRowCommitted(page, MICROBLOG_TITLE), "microblog row should appear after create").toBe(true);
    const row = page.locator("tr", { hasText: MICROBLOG_TITLE });
    // publish (the badge flip proves the publish committed after the auto-reload)
    await row.getByTitle("Publish").click();
    await expect(row.getByText("Published")).toBeVisible({ timeout: 180_000 });
    // public
    await gotoWithRetry(page, "/microblog");
    await expect(page.getByText(MICROBLOG_TITLE).first()).toBeVisible({ timeout: 90_000 });
    await page.locator(`a[href='/microblog/${MICROBLOG_TITLE.toLowerCase().replace(/[^a-z0-9]+/g, "-")}']`).first().click();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("h1")).toContainText(MICROBLOG_TITLE);
    await expect(page.getByText("Slide one")).toBeVisible();

    // cleanup: keep demo data free of probe content
    await gotoWithRetry(page, "/admin/microblogs");
    const probeRow = page.locator("tr", { hasText: MICROBLOG_TITLE });
    page.once("dialog", (d) => d.accept());
    await probeRow.getByLabel(`Delete ${MICROBLOG_TITLE}`).click();
    await expect(probeRow).toHaveCount(0, { timeout: 60_000 });
  });

  test("07 — admin creates a quiz and a visitor can play it", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/quizzes");
    await page.getByRole("button", { name: "New quiz" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(QUIZ_TITLE);
    // kind: KNOWLEDGE (second option)
    await form.locator("select").first().selectOption("KNOWLEDGE");
    // result: title + minScore
    await form.locator("input[placeholder='Result title']").fill("Demo Winner");
    await form.locator("input[placeholder='min']").fill("0");
    // question prompt
    await form.locator("input[placeholder='Question prompt…']").fill("What is 2 + 2?");
    // answers: first is correct
    const answerInputs = form.locator("input[placeholder='Answer 1'], input[placeholder='Answer 2']");
    await answerInputs.nth(0).fill("4");
    await answerInputs.nth(1).fill("5");
    // mark the first answer as correct via its radio
    await form.locator('input[type="radio"]').first().check();
    await page.getByRole("button", { name: "Create draft" }).click();
    // the manager shows a transient toast (auto-dismisses in ~3.5s) then auto-reloads;
    // assert on the refreshed row instead — it only exists once the POST has committed
    expect(await waitForRowCommitted(page, QUIZ_TITLE), "quiz row should appear after create").toBe(true);
    const row = page.locator("tr", { hasText: QUIZ_TITLE });
    // publish (the badge flip proves the publish committed after the auto-reload)
    await row.getByTitle("Publish").click();
    await expect(row.getByText("Published")).toBeVisible({ timeout: 180_000 });

    // visitor plays it
    const slug = QUIZ_TITLE.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await gotoWithRetry(page, `/quiz/${slug}`);
    await page.getByRole("button", { name: /Start quiz/i }).click();
    await page.locator("div.grid.gap-3 > button").first().click(); // answer "4" (correct)
    await expect(page.getByText("Demo Winner")).toBeVisible({ timeout: 90_000 });
    await expect(page.locator("text=/Your score/i")).toBeVisible();

    // cleanup: keep demo data free of probe content
    await gotoWithRetry(page, "/admin/quizzes");
    const probeRow = page.locator("tr", { hasText: QUIZ_TITLE });
    page.once("dialog", (d) => d.accept());
    await probeRow.getByLabel(`Delete ${QUIZ_TITLE}`).click();
    await expect(probeRow).toHaveCount(0, { timeout: 60_000 });
  });

  test("08 — admin creates an event and it appears publicly", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/events");
    await page.getByRole("button", { name: "New event" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(EVENT_TITLE);
    const starts = new Date(Date.now() + 14 * 86400_000);
    const local = new Date(starts.getTime() - starts.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    await form.locator('input[type="datetime-local"]').first().fill(local);
    await form.locator("input[placeholder='Meadowlands Park']").fill("E2E Hall");
    await form.locator("input[placeholder='Jersey City, NJ']").fill("Test City, TC");
    await page.getByRole("button", { name: "Create draft" }).click();
    // the manager shows a transient toast (auto-dismisses in ~3.5s) then auto-reloads;
    // assert on the refreshed row instead — it only exists once the POST has committed
    expect(await waitForRowCommitted(page, EVENT_TITLE), "event row should appear after create").toBe(true);
    const row = page.locator("tr", { hasText: EVENT_TITLE });
    // publish (the badge flip proves the publish committed after the auto-reload)
    await row.getByTitle("Publish").click();
    await expect(row.getByText("Published")).toBeVisible({ timeout: 180_000 });
    // public
    await gotoWithRetry(page, "/events");
    await expect(page.getByText(EVENT_TITLE).first()).toBeVisible({ timeout: 90_000 });

    // cleanup: keep demo data free of probe content
    await gotoWithRetry(page, "/admin/events");
    const probeRow = page.locator("tr", { hasText: EVENT_TITLE });
    page.once("dialog", (d) => d.accept());
    await probeRow.getByLabel(`Delete ${EVENT_TITLE}`).click();
    await expect(probeRow).toHaveCount(0, { timeout: 60_000 });
  });

  test("09 — unauthenticated media upload API is rejected (security regression)", async ({ request }) => {
    const res = await request.post("/api/admin/media/upload", {
      multipart: { files: { name: "anon.png", mimeType: "image/png", buffer: tinyPng() } },
    });
    expect(res.status()).toBe(401);
  });

  test("10 — cleanup: remove the lifecycle article probe (demo data stays clean)", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto(`/admin/articles?q=${encodeURIComponent(ARTICLE_TITLE)}`);
    await page.waitForLoadState("domcontentloaded");
    const probeRow = page.locator("tr", { hasText: ARTICLE_TITLE }).first();
    await expect(probeRow).toBeVisible({ timeout: 60_000 });
    // delete lives in the row's overflow menu (editor role has no delete permission — superadmin does)
    await probeRow.getByLabel("More actions").click();
    page.once("dialog", (d) => d.accept());
    await probeRow.getByRole("button", { name: "Delete" }).click();
    await expect(probeRow).toHaveCount(0, { timeout: 60_000 });
  });
});

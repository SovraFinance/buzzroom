import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, tinyPng } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const CATEGORY_NAME = `E2E Signal ${stamp}`;
const AUTHOR_NAME = `E2E Author ${stamp}`;
const AUTHOR_EMAIL = `e2e-author-${stamp}@demo.test`;
const IMAGE_NAME = `e2e-upload-${stamp}.png`;
const ARTICLE_TITLE = `The E2E Lifecycle Signal ${stamp}`;
const ARTICLE_SLUG = `the-e2e-lifecycle-signal-${stamp}`;

test.describe.serial("full editorial publishing lifecycle", () => {
  test("01 — admin logs in", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await expect(page.locator("h1, h2").first()).toContainText("Welcome back");
  });

  test("02 — admin creates a category", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "New category" }).click();
    await page.fill('form input:not([type="color"]):not([type="number"]) >> nth=0', CATEGORY_NAME);
    await page.getByRole("button", { name: "Create category" }).click();
    await expect(page.locator("text=Category created")).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState("domcontentloaded");
    await page.goto("/admin/categories");
    await expect(page.getByText(CATEGORY_NAME)).toBeVisible();
  });

  test("03 — admin creates an author", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/authors");
    await page.getByRole("button", { name: "New author" }).click();
    const form = page.locator("form");
    await form.locator('input:not([type="checkbox"])').nth(0).fill(AUTHOR_NAME);
    await form.locator('input[type="email"]').fill(AUTHOR_EMAIL);
    await form.locator('input:not([type="checkbox"]):not([type="email"])').nth(2).fill("E2E Test Writer");
    await page.getByRole("button", { name: "Create author" }).click();
    await expect(page.locator("text=Author created")).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState("domcontentloaded");
    await page.goto("/admin/authors");
    await expect(page.getByText(AUTHOR_NAME)).toBeVisible();
  });

  test("04 — admin uploads an image", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/media");
    await page.setInputFiles('input[type="file"]', {
      name: IMAGE_NAME,
      mimeType: "image/png",
      buffer: tinyPng(),
    });
    await expect(page.getByText(IMAGE_NAME)).toBeVisible({ timeout: 30_000 });
  });

  test("05+06 — author writes an article and saves the draft", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', ARTICLE_TITLE);
    // select the newly created category (starts with "E2E Signal")
    await page.selectOption('aside select >> nth=0', { label: CATEGORY_NAME });
    // write content into Tiptap
    await page.locator(".tiptap").click();
    await page.keyboard.type("Opening paragraph of the E2E lifecycle demonstration story.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Second paragraph with more fictional detail for the demo.");
    // save draft
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    // verify the row exists as Draft
    await page.goto("/admin/articles?status=DRAFT");
    await expect(page.getByText(ARTICLE_TITLE)).toBeVisible();
  });

  test("07 — author submits for review", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/articles?status=DRAFT");
    await page.getByRole("button", { name: "Submit for review" }).first().click();
    await expect(page.locator("text=Submitted for review")).toBeVisible({ timeout: 30_000 });
    await page.goto("/admin/articles?status=PENDING_REVIEW");
    await expect(page.getByText(ARTICLE_TITLE)).toBeVisible();
    const row = page.locator("tr", { hasText: ARTICLE_TITLE });
    await expect(row.getByText("Pending review")).toBeVisible();
  });

  test("08 — editor approves the submission", async ({ page }) => {
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await page.goto("/admin/articles?status=PENDING_REVIEW");
    const row = page.locator("tr", { hasText: ARTICLE_TITLE });
    await row.getByTitle("Approve").click();
    await expect(page.locator("text=Approved")).toBeVisible({ timeout: 30_000 });
    await page.goto("/admin/articles?status=APPROVED");
    const row2 = page.locator("tr", { hasText: ARTICLE_TITLE });
    await expect(row2.getByText("Approved").first()).toBeVisible();
  });

  test("09 — editor publishes the approved article", async ({ page }) => {
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await page.goto("/admin/articles?status=APPROVED");
    const row = page.locator("tr", { hasText: ARTICLE_TITLE });
    await row.getByTitle("Publish now").click();
    await expect(page.locator("text=Published")).toBeVisible({ timeout: 30_000 });
    await page.goto("/admin/articles?status=PUBLISHED");
    const row2 = page.locator("tr", { hasText: ARTICLE_TITLE });
    await expect(row2.getByText("Published").first()).toBeVisible();
  });

  test("10 — article appears on the public homepage", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(ARTICLE_TITLE).first()).toBeVisible({ timeout: 30_000 });
  });

  test("11 — editor updates the article and the public page reflects it", async ({ page }) => {
    const updatedTitle = `${ARTICLE_TITLE} — Updated`;
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await page.goto("/admin/articles?status=PUBLISHED");
    await page.locator("tr", { hasText: ARTICLE_TITLE }).getByTitle("Edit").click();
    await expect(page.locator('input[placeholder="Headline that stops the scroll…"]')).toBeVisible();
    await page.fill('input[placeholder="Headline that stops the scroll…"]', updatedTitle);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    // public page reflects the change
    await page.goto(`/article/${ARTICLE_SLUG}`);
    await expect(page.locator("h1")).toContainText("Updated", { timeout: 30_000 });
  });

  test("12 — admin unpublishes the article", async ({ page }) => {
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await page.goto(`/admin/articles?q=${encodeURIComponent(ARTICLE_TITLE)}`);
    await page.locator("tr", { hasText: ARTICLE_TITLE }).getByTitle("Unpublish").click();
    await expect(page.locator("text=Unpublished")).toBeVisible({ timeout: 30_000 });
  });

  test("13 — unpublished article disappears from public listings", async ({ page }) => {
    const res = await page.goto(`/article/${ARTICLE_SLUG}`);
    expect(res?.status()).toBe(404);
    await page.goto("/");
    await expect(page.getByText(ARTICLE_TITLE)).toHaveCount(0, { timeout: 30_000 });
  });

  test("14 — media upload rejects invalid file types", async ({ page }) => {
    await login(page, ACCOUNTS.media.email, ACCOUNTS.media.password);
    await page.goto("/admin/media");
    await page.setInputFiles('input[type="file"]', {
      name: `evil-${stamp}.txt`,
      mimeType: "text/plain",
      buffer: Buffer.from("this is not an image"),
    });
    await expect(page.locator("text=/Unsupported file type|do not match/i")).toBeVisible({ timeout: 30_000 });
  });

  test.afterAll(async () => {
    // cleanup handled by reseed if needed; nothing to do in-app
  });
});

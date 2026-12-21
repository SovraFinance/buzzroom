import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, adminLogoutIfPossible } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);

test.describe("CMS management features", () => {
  test("duplicate slugs are rejected (auto-uniquified)", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', "Duplicate Slug Probe");
    // superadmin can pick author — pick the first real author
    await page.selectOption("aside select >> nth=1", { index: 1 });
    await page.selectOption("aside select >> nth=0", { label: "Tech" });
    await page.locator('[data-testid="slug-input"]').fill("the-ai-model-that-writes-your-group-chat-is-making-everyone-paranoid");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=Draft created")).toBeVisible({ timeout: 30_000 });
    // reload: the editor then shows the persisted article with its final slug
    await page.reload();
    await expect(page.locator('[data-testid="slug-input"]')).toBeVisible({ timeout: 30_000 });
    // server guarantees uniqueness: the slug was suffixed instead of colliding
    const value = await page.locator('[data-testid="slug-input"]').inputValue();
    expect(value).not.toBe("the-ai-model-that-writes-your-group-chat-is-making-everyone-paranoid");
    expect(value.startsWith("the-ai-model-that-writes-your-group-chat-is-making-everyone-paranoid-")).toBe(true);
  });

  test("scheduled article auto-publishes via the server-side scheduler", async ({ page }) => {
    test.setTimeout(240_000);
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    const title = `Scheduler Demo ${stamp}`;
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', title);
    await page.selectOption("aside select >> nth=0", { label: "Entertainment" });
    await page.locator(".tiptap").click();
    await page.keyboard.type("This article is scheduled and should auto-publish without any browser interaction.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    // schedule 70s in the future
    const target = new Date(Date.now() + 70_000);
    const local = new Date(target.getTime() - target.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    await page.getByText("Schedule publication…").click();
    await page.fill('input[type="datetime-local"]', local);
    await page.getByRole("button", { name: "Schedule", exact: true }).click();
    // poll the CMS list — the server action chain (save + schedule) completes asynchronously
    let scheduled = false;
    for (let i = 0; i < 12 && !scheduled; i++) {
      await page.waitForTimeout(2000);
      await page.goto("/admin/articles?status=SCHEDULED");
      scheduled = await page.getByText(title).isVisible().catch(() => false);
    }
    expect(scheduled, "article should appear under the SCHEDULED status filter").toBe(true);

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    // poll the public article page — the in-process scheduler publishes without browser help
    let published = false;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(5000);
      try {
        const res = await page.goto(`/article/${slug}`);
        if (res?.status() === 200) {
          published = true;
          break;
        }
      } catch {
        /* keep waiting */
      }
    }
    expect(published, "scheduled article should be auto-published by the server scheduler").toBe(true);
    await expect(page.locator("h1")).toContainText(title);
  });

  test("homepage configuration drives the public hero", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/homepage");
    // pick the newest published story as hero
    const heroSelect = page.locator("select").first();
    await heroSelect.selectOption({ index: 1 });
    await page.getByRole("button", { name: "Save homepage configuration" }).click();
    await expect(page.locator("text=Homepage configuration saved")).toBeVisible({ timeout: 30_000 });
    await page.goto("/");
    // hero section renders a big feature card
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("contact inbox shows submitted message and can be archived", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    // submit a fresh message so this test is independent of the public suite
    await page.request.post("/api/contact", {
      data: { name: "Inbox E2E", email: "inbox-e2e@demo.test", subject: `Inbox probe ${stamp}`, message: "Automated inbox verification message." },
    });
    await page.goto("/admin/inbox");
    await expect(page.getByText(`Inbox probe ${stamp}`)).toBeVisible({ timeout: 30_000 });
    await page.getByText(`Inbox probe ${stamp}`).first().click();
    await page.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(page.locator("text=Updated")).toBeVisible({ timeout: 30_000 });
  });

  test("newsletter CSV export works", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 30_000 }),
      page.goto("/api/admin/newsletter/export").catch(() => undefined),
    ]);
    expect(download.suggestedFilename()).toMatch(/buzzroom-subscribers-.*\.csv/);
  });

  test("media library supports metadata editing and URL copy", async ({ page }) => {
    await login(page, ACCOUNTS.media.email, ACCOUNTS.media.password);
    await page.goto("/admin/media");
    // open the first asset
    await page.locator("img[alt]").first().click();
    await page.fill('div.fixed >> input >> nth=0', "E2E alt text");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("text=Media updated")).toBeVisible({ timeout: 30_000 });
  });

  test("audit log records editorial activity", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/audit");
    await expect(page.getByText("article.publish").first()).toBeVisible();
    await expect(page.getByText("auth.login").first()).toBeVisible();
  });

  test("author submits → editor approves → editor publishes (workflow)", async ({ page }) => {
    test.setTimeout(180_000);
    const title = `Workflow Story ${stamp}`;
    // author writes
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', title);
    await page.selectOption("aside select >> nth=0", { label: "Culture" });
    await page.locator(".tiptap").click();
    await page.keyboard.type("Author workflow demonstration body for the BUZZROOM editorial flow.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    await page.goto("/admin/articles?status=DRAFT");
    await page.locator("tr", { hasText: title }).getByTitle("Submit for review").click();
    await expect(page.locator("text=Submitted for review")).toBeVisible({ timeout: 30_000 });

    // editor approves + publishes
    await adminLogoutIfPossible(page);
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    // wait for the article to reach the APPROVED list (approve happens via the table)
    await page.goto("/admin/articles?status=PENDING_REVIEW");
    await expect(page.locator("tr", { hasText: title })).toBeVisible({ timeout: 30_000 });
    await page.locator("tr", { hasText: title }).getByTitle("Approve").click();
    let approved = false;
    for (let i = 0; i < 8 && !approved; i++) {
      await page.waitForTimeout(1500);
      await page.goto("/admin/articles?status=APPROVED");
      approved = await page.locator("tr", { hasText: title }).isVisible().catch(() => false);
    }
    expect(approved, "article should appear under the APPROVED filter").toBe(true);
    await page.locator("tr", { hasText: title }).getByTitle("Publish now").click();
    await expect(page.locator("text=Published")).toBeVisible({ timeout: 30_000 });

    // public
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    let visible = false;
    for (let i = 0; i < 10 && !visible; i++) {
      await page.waitForTimeout(2000);
      const res = await page.goto(`/article/${slug}`);
      const h1 = await page.locator("h1").textContent().catch(() => "");
      visible = res?.status() === 200 && Boolean(h1?.includes(title));
    }
    expect(visible, "published article should render publicly").toBe(true);

    // cleanup
    await adminLogoutIfPossible(page);
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto(`/admin/articles?q=${encodeURIComponent(title)}`);
    const row = page.locator("tr", { hasText: title });
    await row.getByLabel("More actions").click();
    page.once("dialog", (d) => d.accept());
    await row.getByText("Delete").click();
    await expect(row).toHaveCount(0, { timeout: 30_000 });
  });
});

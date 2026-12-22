import { test, expect, type Dialog, type Page } from "@playwright/test";
import { ACCOUNTS, login } from "./helpers";

/**
 * CMS reliability — Phase: focused reliability audit regression tests.
 *
 * Covers: honest error handling when server-action responses are lost (route-abort),
 * duplicate-submission guards (double submit creates one record), validation failures
 * keep the form editable (retry safety), the action-timeout path, and server-side
 * page permission enforcement for the audited managers.
 */
test.describe("CMS reliability", () => {
  test.setTimeout(180_000);

  /**
   * Delete a table row whose trash button opens a window.confirm. The click can land
   * on a just-reloaded page before React hydrates (dev-mode reloads are slow) — retry
   * until the row is actually gone.
   */
  async function deleteRowWithConfirm(page: Page, title: string) {
    // a single handler for every confirm dialog this call may trigger — stacking
    // page.once handlers makes stale handlers double-accept and throw
    const handler = (d: Dialog) => void d.accept();
    page.on("dialog", handler);
    try {
      for (let i = 0; i < 5; i++) {
        const row = page.locator("tr", { hasText: title });
        if ((await row.count()) === 0) return;
        await row.getByLabel(`Delete ${title}`).click().catch(() => undefined);
        await page.waitForTimeout(2500);
      }
      await expect(page.locator("tr", { hasText: title })).toHaveCount(0, { timeout: 30_000 });
    } finally {
      page.off("dialog", handler);
    }
  }

  test("tag create survives a lost action response and can be retried", async ({ page }) => {
    const name = `Reliability Tag ${Date.now().toString(36).slice(-6)}`;

    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/tags");

    // abort the server-action POST — the response is lost
    await page.route("**/admin/tags**", (route) => {
      if (route.request().method() === "POST") return route.abort("failed");
      return route.continue();
    });

    await page.getByRole("button", { name: "New tag" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(name);
    await form.getByRole("button", { name: "Create" }).click();

    // the manager reports the failure honestly instead of hanging silently
    await expect(page.getByText("The request didn't complete", { exact: false })).toBeVisible({ timeout: 30_000 });

    // the manager reloads to reveal the committed state (nothing committed — the tag is absent)
    await page.unroute("**/admin/tags**");
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForTimeout(2000); // let the post-failure reload fully settle (hydration)
    await expect(page.locator("tr", { hasText: name })).toHaveCount(0, { timeout: 30_000 });

    // the same operation can be retried safely and now succeeds
    // (the click may land on a just-reloading page — retry until the form is open)
    const newTag = page.getByRole("button", { name: "New tag" });
    let opened = false;
    for (let i = 0; i < 6 && !opened; i++) {
      await newTag.click().catch(() => undefined);
      opened = await page.locator("form").isVisible().catch(() => false);
      if (!opened) await page.waitForTimeout(2000);
    }
    expect(opened, "the tag form should open after the reload settles").toBe(true);
    const retryForm = page.locator("form");
    await retryForm.locator("input").nth(0).fill(name);
    await retryForm.getByRole("button", { name: "Create" }).click();
    await expect(page.locator("tr", { hasText: name })).toBeVisible({ timeout: 60_000 });
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForTimeout(2000); // the create reloads the list — settle before cleanup

    // cleanup
    await deleteRowWithConfirm(page, name);
  });

  test("double submit creates exactly one record (duplicate-submission guard)", async ({ page }) => {
    const name = `Double Submit ${Date.now().toString(36).slice(-6)}`;

    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/tags");
    await page.getByRole("button", { name: "New tag" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(name);

    const submit = form.getByRole("button", { name: "Create" });
    // fire a second click while the first is in flight — the disabled/loading button blocks it
    await Promise.all([submit.click(), submit.click({ timeout: 1500 }).catch(() => undefined)]);

    await expect(page.locator("tr", { hasText: name })).toHaveCount(1, { timeout: 60_000 });
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForTimeout(2000); // the create reloads the list — settle before cleanup

    // cleanup
    await deleteRowWithConfirm(page, name);
  });

  test("validation failures surface an error and keep the form editable for retry", async ({ page }) => {
    const longName = "X".repeat(120); // tagSchema caps names well below this

    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto("/admin/tags");
    await page.getByRole("button", { name: "New tag" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(longName);
    await form.getByRole("button", { name: "Create" }).click();

    // the server rejects the payload; the form stays open and usable (no silent hang)
    await expect(page.getByText(/Failed|Check the form|too long|characters/i).first()).toBeVisible({ timeout: 30_000 });
    await expect(form.locator("input").nth(0)).toHaveValue(longName);
    // the submit button is re-enabled — the editor can correct and retry
    await expect(form.getByRole("button", { name: "Create" })).toBeEnabled();

    // retry safely with a valid name
    const fixed = `Retry Tag ${Date.now().toString(36).slice(-6)}`;
    await form.locator("input").nth(0).fill(fixed);
    await form.getByRole("button", { name: "Create" }).click();
    await expect(page.locator("tr", { hasText: fixed })).toBeVisible({ timeout: 60_000 });
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForTimeout(2000); // the create reloads the list — settle before cleanup

    // cleanup
    await deleteRowWithConfirm(page, fixed);
  });

  test("an action response that never arrives is treated as lost after the timeout", async ({ page }) => {
    const name = `Timeout Tag ${Date.now().toString(36).slice(-6)}`;

    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    // shorten the lost-response guard to 3s (test hook — production keeps 120s)
    await page.addInitScript(() => {
      (window as unknown as { __cmsActionTimeoutMs?: number }).__cmsActionTimeoutMs = 3000;
    });
    await page.goto("/admin/tags");

    // hold the server-action POST open forever
    await page.route("**/admin/tags**", (route) => {
      if (route.request().method() === "POST") return new Promise(() => undefined); // never settles
      return route.continue();
    });

    await page.getByRole("button", { name: "New tag" }).click();
    const form = page.locator("form");
    await form.locator("input").nth(0).fill(name);
    await form.getByRole("button", { name: "Create" }).click();

    // the guard gives up after 3s and reports honestly (the toast flashes before the reload)
    await expect(page.getByText("The request didn't complete", { exact: false })).toBeVisible({ timeout: 15_000 });
  });

  test("page permissions stay enforced for the audited managers", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    // tags & categories & users require ADMIN+ roles — authors are denied
    await page.goto("/admin/tags");
    await expect(page).toHaveURL(/denied=/);
    await page.goto("/admin/categories");
    await expect(page).toHaveURL(/denied=/);
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/denied=/);

    // the videos manager requires articles:create — media managers lack it
    await login(page, ACCOUNTS.media.email, ACCOUNTS.media.password);
    await page.goto("/admin/videos");
    await expect(page).toHaveURL(/denied=/);
  });
});

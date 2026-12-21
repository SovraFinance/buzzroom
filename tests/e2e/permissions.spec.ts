import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, adminLogoutIfPossible, tinyPng } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);

test.describe("roles & permissions", () => {
  test("author cannot reach user management", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/denied=users/);
  });

  test("contributor cannot reach categories", async ({ page }) => {
    await login(page, ACCOUNTS.contributor.email, ACCOUNTS.contributor.password);
    await page.goto("/admin/categories");
    await expect(page).toHaveURL(/denied=categories/);
  });

  test("media manager cannot create articles", async ({ page }) => {
    await login(page, ACCOUNTS.media.email, ACCOUNTS.media.password);
    await page.goto("/admin/articles/new");
    await expect(page).toHaveURL(/denied=articles/);
  });

  test("author cannot publish (no publish button in editor)", async ({ page }) => {
    await login(page, ACCOUNTS.author.email, ACCOUNTS.author.password);
    await page.goto("/admin/articles/new");
    await page.fill('input[placeholder="Headline that stops the scroll…"]', `Perm check ${stamp}`);
    await page.selectOption("aside select >> nth=0", { label: "Lifestyle" });
    await page.locator(".tiptap").click();
    await page.keyboard.type("Permission checking article body.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("text=All changes saved")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Publish now" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
    // cleanup: delete draft as superadmin
    await adminLogoutIfPossible(page);
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await page.goto(`/admin/articles?q=${encodeURIComponent(`Perm check ${stamp}`)}`);
    const row = page.locator("tr", { hasText: `Perm check ${stamp}` });
    await row.getByLabel("More actions").click();
    page.once("dialog", (d) => d.accept());
    await row.getByText("Delete").click();
    // the row disappears from the list once deleted
    await expect(row).toHaveCount(0, { timeout: 30_000 });
  });

  test("super admin can reach everything", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    for (const path of ["/admin/users", "/admin/settings", "/admin/audit", "/admin/homepage", "/admin/inbox"]) {
      await page.goto(path);
      await expect(page).not.toHaveURL(/denied=/);
    }
  });

  test("unauthenticated media upload API is rejected", async ({ request }) => {
    const res = await request.post("/api/admin/media/upload", {
      multipart: {
        files: {
          name: "anon.png",
          mimeType: "image/png",
          buffer: tinyPng(),
        },
      },
    });
    expect(res.status()).toBe(401);
  });
});

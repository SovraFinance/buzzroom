import { test, expect } from "@playwright/test";
import { ACCOUNTS, login, logout } from "./helpers";

test.describe("admin authentication", () => {
  test("unauthenticated access redirects to login", async ({ page }) => {
    await page.goto("/admin/articles");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByText("Log in to the CMS")).toBeVisible();
  });

  test("wrong credentials are rejected", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill('input[name="email"]', ACCOUNTS.editor.email);
    await page.fill('input[name="password"]', "totally-wrong-password");
    await page.click('button[type="submit"]');
    await expect(page.getByText(/Wrong email or password/)).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("editor can log in and log out", async ({ page }) => {
    await login(page, ACCOUNTS.editor.email, ACCOUNTS.editor.password);
    await expect(page).toHaveURL(/\/admin/);
    await logout(page);
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("logout ends the session", async ({ page }) => {
    await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
    await logout(page); // strict: throws if the logout navigation fails
    // unique URL bypasses bfcache — a real request must hit the protected route
    await page.goto(`/admin/settings?verify=${Date.now()}`);
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("login page is never indexed", async ({ page }) => {
    await page.goto("/admin/login");
    const html = await page.content();
    expect(html).toContain("noindex");
  });
});

import { Page } from "@playwright/test";

export const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100";

export const ACCOUNTS = {
  superadmin: { email: "superadmin@buzzroom.test", password: "Admin!2026" },
  admin: { email: "admin@buzzroom.test", password: "Admin!2026" },
  editor: { email: "editor@buzzroom.test", password: "Editor!2026" },
  author: { email: "author@buzzroom.test", password: "Author!2026" },
  contributor: { email: "contributor@buzzroom.test", password: "Contributor!2026" },
  media: { email: "media@buzzroom.test", password: "Media!2026" },
};

export async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(
    (url) =>
      url.pathname.startsWith("/admin") &&
      !url.pathname.startsWith("/admin/login") &&
      !url.pathname.startsWith("/admin/forgot-password") &&
      !url.pathname.startsWith("/admin/reset-password"),
    { timeout: 30_000 },
  );
  await page.waitForLoadState("domcontentloaded");
}

export async function logout(page: Page) {
  // desktop sidebar logout button
  const btn = page.getByRole("button", { name: "Log out" }).first();
  await btn.click();
  await page.waitForURL(/\/admin\/login/, { timeout: 30_000 });
}

/** Minimal valid 1x1 PNG. */
export function tinyPng(): Buffer {
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
}

export async function adminLogoutIfPossible(page: Page) {
  try {
    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    if (page.url().includes("/admin/login")) return;
    const btn = page.getByLabel("Log out");
    if (await btn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      await btn.first().click();
      await page.waitForURL(/\/admin\/login/, { timeout: 30_000 });
    }
  } catch {
    /* ignore */
  }
}

/**
 * Navigate with a retry: on production, a goto can be aborted (net::ERR_ABORTED) when
 * the app's own auto-reload timer fires at the same moment. The retry lands cleanly.
 */
export async function gotoWithRetry(page: Page, url: string, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      await page.goto(url, { waitUntil: "load", timeout: 60_000 });
      return;
    } catch (error) {
      const message = String(error);
      const retriable = message.includes("ERR_ABORTED") || message.includes("ERR_NETWORK_CHANGED");
      if (!retriable || i === attempts - 1) throw error;
      await page.waitForTimeout(2000);
    }
  }
}

/**
 * Wait for a table row that only appears once a server action has committed AND the
 * manager's auto-reload has landed. On slow runs the action response can be lost
 * (serverless recycle) while the write still commits — force one reload near the end
 * to pick up the committed state instead of failing on a row that exists server-side.
 */
export async function waitForRowCommitted(page: Page, title: string, timeoutMs = 180_000) {
  const row = page.locator("tr", { hasText: title });
  const deadline = Date.now() + timeoutMs;
  let reloaded = false;
  while (Date.now() < deadline) {
    if (await row.isVisible().catch(() => false)) return true;
    if (!reloaded && Date.now() > deadline - 45_000) {
      // no sign of the row and the app didn't reload on its own — check the committed state
      await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
      reloaded = true;
    }
    await page.waitForTimeout(2000);
  }
  return await row.isVisible().catch(() => false);
}

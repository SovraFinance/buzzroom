import { test, expect } from "@playwright/test";
import { ACCOUNTS, login } from "./helpers";

test("probe production logout cookie state", async ({ page }) => {
  await login(page, ACCOUNTS.superadmin.email, ACCOUNTS.superadmin.password);
  const before = await page.context().cookies();
  console.log("BEFORE session cookies:", before.filter((c) => c.name.includes("session")).map((c) => `${c.name} @ ${c.domain}`));

  await page.goto("/api/auth/force-signout");
  console.log("URL after force-signout:", page.url());

  const after = await page.context().cookies();
  console.log("AFTER session cookies:", after.filter((c) => c.name.includes("session")).map((c) => `${c.name} @ ${c.domain} value=${c.value.slice(0, 15)}`));

  await page.goto("/admin");
  console.log("URL after goto /admin:", page.url());
});

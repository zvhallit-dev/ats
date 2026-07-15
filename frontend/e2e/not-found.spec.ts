import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";

test.describe("not-found handling", () => {
  test("a nonexistent mission id shows a not-found state, not an infinite spinner", async ({ page }) => {
    await login(page, USERS.recruiter);
    await page.goto("/missions/does-not-exist");
    await expect(page.getByText("Not found")).toBeVisible();
    await expect(page.getByText("← All missions")).toBeVisible();
  });

  test("a nonexistent candidate id shows a not-found state", async ({ page }) => {
    await login(page, USERS.recruiter);
    await page.goto("/candidates/does-not-exist");
    await expect(page.getByText("Not found")).toBeVisible();
  });

  test("a nonexistent client id shows a not-found state", async ({ page }) => {
    await login(page, USERS.recruiter);
    await page.goto("/clients/does-not-exist");
    await expect(page.getByText("Not found")).toBeVisible();
  });
});

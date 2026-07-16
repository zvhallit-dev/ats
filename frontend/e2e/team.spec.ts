import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";

test.describe("team / role management", () => {
  test("a recruiter cannot access the Team page or see it in the nav", async ({ page }) => {
    await login(page, USERS.recruiter);
    await expect(page.getByRole("link", { name: "Team" })).toHaveCount(0);

    await page.goto("/team");
    await expect(page.getByText("Not authorized")).toBeVisible();
  });

  test("a BU Manager can promote a recruiter and demote them back", async ({ page }) => {
    await login(page, USERS.manager);
    await page.getByRole("link", { name: "Team" }).click();
    await page.waitForURL("**/team");

    const row = page.locator(`[data-user-email="${USERS.recruiter.email}"]`);
    await expect(row.getByText("Recruiter", { exact: true })).toBeVisible();

    await row.getByText("Promote to BU Manager").click();
    await expect(row.getByText("BU Manager", { exact: true })).toBeVisible();
    await expect(row.getByText("Demote to Recruiter")).toBeVisible();

    await row.getByText("Demote to Recruiter").click();
    await expect(row.getByText("Recruiter", { exact: true })).toBeVisible();
  });

  test("a BU Manager cannot change their own role", async ({ page }) => {
    await login(page, USERS.manager);
    await page.goto("/team");
    const selfRow = page.locator(`[data-user-email="${USERS.manager.email}"]`);
    await expect(selfRow.getByText("Promote to BU Manager")).toHaveCount(0);
    await expect(selfRow.getByText("Demote to Recruiter")).toHaveCount(0);
  });
});

import { test, expect } from "@playwright/test";
import { login, logout, USERS } from "./helpers";

test.describe("authentication", () => {
  test("rejects invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', USERS.recruiter);
    await page.fill('input[type="password"]', "wrong-password");
    await page.click('button[type="submit"]');
    await expect(page.getByText(/invalid credentials/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("logs a recruiter in and shows the recruiter-scoped dashboard", async ({ page }) => {
    await login(page, USERS.recruiter);
    await expect(page.getByText("Welcome back")).toBeVisible();
    // Recruiter should not see the manager's team-wide approval queue heading.
    await expect(page.getByText("Pending your approval")).toHaveCount(0);
  });

  test("logs a BU Manager in and shows the team-wide dashboard", async ({ page }) => {
    await login(page, USERS.manager);
    await expect(page.getByText("Team overview")).toBeVisible();
  });

  test("404s / redirects to login for a protected page when signed out", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login");
  });

  test("sign out returns to the login screen", async ({ page }) => {
    await login(page, USERS.recruiter);
    await logout(page);
    await expect(page).toHaveURL(/\/login/);
  });
});

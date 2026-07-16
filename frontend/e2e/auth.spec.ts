import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers";

// Real Universal Login and the real /auth/logout redirect both require a
// live Auth0 tenant and aren't exercised here — see auth-mock.ts and the
// Auth0 setup guide. This suite covers what the app itself controls: route
// protection, role-scoped dashboards, and first-login provisioning.
test.describe("authentication", () => {
  test("redirects to /login when visiting a protected route while signed out", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login");
  });

  test("a mocked recruiter login shows the recruiter-scoped dashboard", async ({ page }) => {
    await login(page, USERS.recruiter);
    await expect(page.getByText("Welcome back")).toBeVisible();
    await expect(page.getByText("Pending your approval")).toHaveCount(0);
  });

  test("a mocked BU Manager login shows the team-wide dashboard", async ({ page }) => {
    await login(page, USERS.manager);
    await expect(page.getByText("Team overview")).toBeVisible();
  });

  test("a brand-new email is auto-provisioned as a Recruiter on first login", async ({ page }) => {
    const email = `e2e-new-${Date.now()}@example.com`;
    await login(page, { email, name: "Brand New Recruiter" });
    await expect(page.getByText("Welcome back")).toBeVisible();
    await expect(page.getByText("Pending your approval")).toHaveCount(0);
  });
});

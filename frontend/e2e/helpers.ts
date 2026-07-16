import type { Page } from "@playwright/test";
import { mockLogin } from "./auth-mock";

export const USERS = {
  recruiter: { email: "rana.elamin@xperts4.com", name: "Rana El Amin" },
  recruiter2: { email: "karim.fares@xperts4.com", name: "Karim Fares" },
  manager: { email: "sami.tabet@xperts4.com", name: "Sami Tabet" },
};

// Injects a mocked Auth0 session (see auth-mock.ts) rather than driving the
// real Universal Login page — the seeded demo users get linked to this
// mocked identity by email on first hit, exactly like a real first login.
export async function login(page: Page, user: { email: string; name: string }) {
  await mockLogin(page.context(), user.email, user.name);
  await page.goto("/dashboard");
  await page.waitForURL("**/dashboard");
}

// "Switches" identity by replacing the session cookie directly, since the
// real /auth/logout route redirects to Auth0 itself (not exercisable
// without a live tenant). Used where a test needs to act as two different
// users in sequence (e.g. recruiter hits a gate, manager approves it).
export async function switchUser(page: Page, user: { email: string; name: string }) {
  await page.context().clearCookies();
  await login(page, user);
}

export function uniqueName(prefix: string) {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

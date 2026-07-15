import type { Page } from "@playwright/test";

export const USERS = {
  recruiter: "rana.elamin@xperts4.com",
  recruiter2: "karim.fares@xperts4.com",
  manager: "sami.tabet@xperts4.com",
};
export const PASSWORD = "password123";

export async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard");
}

export async function logout(page: Page) {
  await page.getByText("Sign out").click();
  await page.waitForURL("**/login");
}

export function uniqueName(prefix: string) {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

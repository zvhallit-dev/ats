import { test, expect } from "@playwright/test";
import { login, switchUser, USERS, uniqueName } from "./helpers";

test.describe("pipeline: full 7-stage flow with both compliance gates", () => {
  test("create candidate + mission, attach, and progress through every stage", async ({ page }) => {
    const candidateName = uniqueName("E2E Candidate");
    const missionTitle = uniqueName("E2E Mission");

    await login(page, USERS.recruiter);

    // Create a candidate
    await page.goto("/candidates");
    await page.getByText("New candidate").click();
    await page.locator("label:has-text('Full name') input").fill(candidateName);
    await page.locator("label:has-text('Current role') input").fill("QA Automation Engineer");
    await page.locator('input[type="email"]').fill(`${candidateName.replace(/\s+/g, ".").toLowerCase()}@example.com`);
    await page.locator("label:has-text('Country') input").fill("Portugal");
    await page.locator("label:has-text('Location') input").fill("Lisbon, Portugal");
    await page.getByText("Create candidate").click();
    await expect(page.getByText(candidateName)).toBeVisible();

    // Create a mission
    await page.goto("/missions");
    await page.getByText("New mission").click();
    await page.locator("label:has-text('Title') input").fill(missionTitle);
    await page.locator("label:has-text('Location') input").fill("Lisbon");
    await page.locator("label:has-text('Fee amount') input").fill("12000");
    await page.getByText("Create mission").click();
    await expect(page.getByText(missionTitle)).toBeVisible();

    // Attach the candidate
    await page.getByText(missionTitle).click();
    await page.waitForURL(/\/missions\//);
    await page.getByText("Attach candidate").click();
    await page.fill('input[placeholder="Search the talent pool…"]', candidateName);
    await expect(page.getByText("Attach", { exact: true })).toHaveCount(1);
    await page.getByText("Attach", { exact: true }).click();
    await expect(page.locator(`[data-candidate-id]`).filter({ hasText: candidateName })).toBeVisible();

    const card = () => page.locator("[data-candidate-id]").filter({ hasText: candidateName });

    // Longlist -> Shortlist
    await card().getByText("Advance").click();
    await expect(page.locator(".rounded-2xl", { hasText: "Shortlist" }).locator(`text=${candidateName}`)).toBeVisible();

    // Shortlist -> Interview
    await card().getByText("Advance").click();

    // Interview -> CV Sent triggers the consent modal
    await card().getByText("Advance").click();
    await expect(page.getByText("Candidate consent required")).toBeVisible();
    const confirmBtn = page.getByText("Confirm consent & send CV");
    await expect(confirmBtn).toBeDisabled();
    await page.locator('input[type="checkbox"]').check();
    await confirmBtn.click();
    // Two sequential API calls (consent, then stage), each through the BFF
    // proxy — give this more headroom than the default 5s.
    await expect(page.getByText("Candidate consent required")).toHaveCount(0, { timeout: 15000 });
    await expect(card().getByText("Awaiting manager approval")).toBeVisible();

    // Recruiter is blocked from Submitted to Client without manager approval
    await card().getByText("Advance").click();
    await expect(page.getByText(/BU Manager must approve/i)).toBeVisible();

    // Manager approves
    await switchUser(page, USERS.manager);
    await page.goto("/missions");
    await page.getByText(missionTitle).click();
    await card().getByText("Approve CV").click();
    await expect(card().getByText("Approved by manager")).toBeVisible();

    // Recruiter can now advance to Submitted to Client, then Offer, then Placed
    await switchUser(page, USERS.recruiter);
    await page.goto("/missions");
    await page.getByText(missionTitle).click();

    await card().getByText("Advance").click(); // -> Submitted to Client
    await card().getByText("Advance").click(); // -> Offer
    await card().getByText("Advance").click(); // -> Placed

    await expect(page.locator(".rounded-2xl", { hasText: "Placed" }).locator(`text=${candidateName}`)).toBeVisible();
    // No Advance button once Placed (end of pipeline).
    await expect(card().getByText("Advance")).toHaveCount(0);
  });
});

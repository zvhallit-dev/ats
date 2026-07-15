import { test, expect } from "@playwright/test";
import { login, USERS, uniqueName } from "./helpers";

test.describe("reject / withdraw candidate", () => {
  test("rejecting a candidate requires a reason, moves them out of the board, and allows reactivation", async ({ page }) => {
    const candidateName = uniqueName("Reject Candidate");
    const missionTitle = uniqueName("Reject Mission");

    await login(page, USERS.recruiter);

    await page.goto("/candidates");
    await page.getByText("New candidate").click();
    await page.locator("label:has-text('Full name') input").fill(candidateName);
    await page.locator("label:has-text('Current role') input").fill("Site Engineer");
    await page.locator('input[type="email"]').fill(`${candidateName.replace(/\s+/g, ".").toLowerCase()}@example.com`);
    await page.locator("label:has-text('Country') input").fill("Spain");
    await page.locator("label:has-text('Location') input").fill("Madrid, Spain");
    await page.getByText("Create candidate").click();
    await expect(page.getByText(candidateName)).toBeVisible();

    await page.goto("/missions");
    await page.getByText("New mission").click();
    await page.locator("label:has-text('Title') input").fill(missionTitle);
    await page.locator("label:has-text('Location') input").fill("Madrid");
    await page.locator("label:has-text('Fee amount') input").fill("9000");
    await page.getByText("Create mission").click();
    await page.getByText(missionTitle).click();

    await page.getByText("Attach candidate").click();
    await page.fill('input[placeholder="Search the talent pool…"]', candidateName);
    await expect(page.getByText("Attach", { exact: true })).toHaveCount(1);
    await page.getByText("Attach", { exact: true }).click();

    const card = () => page.locator("[data-candidate-id]").filter({ hasText: candidateName });
    await expect(card()).toBeVisible();

    // Reject without a reason is blocked by the disabled confirm button.
    await card().getByText("Reject", { exact: true }).click();
    const confirmReject = page.getByText("Confirm reject");
    await expect(confirmReject).toBeDisabled();

    await page.fill("textarea", "Failed background check.");
    await confirmReject.click();

    // Card disappears from the active board.
    await expect(card()).toHaveCount(0);

    // Shows up in the rejected/withdrawn section with the reason.
    await page.getByText(/Rejected \/ withdrawn/).click();
    await expect(page.getByText(candidateName)).toBeVisible();
    await expect(page.getByText("Failed background check.")).toBeVisible();

    // Reactivate brings it back to the active board.
    await page.getByText("Reactivate").click();
    await expect(card()).toBeVisible();
  });
});

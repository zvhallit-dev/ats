import { defineConfig, devices } from "@playwright/test";

// Assumes both the backend (http://localhost:4000) and frontend
// (http://localhost:3000) dev servers are already running, and the
// database is seeded (npm run seed in backend/). This suite creates its
// own missions/candidates via the UI, so it's safe to re-run without a DB
// reset — it only reads the seeded users for login.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Set PLAYWRIGHT_CHROMIUM_PATH to pin a pre-installed browser (used in some
        // sandboxes). Unset in CI/normal dev, where Playwright's own installed
        // browser (via `npx playwright install`) is used instead.
        ...(process.env.PLAYWRIGHT_CHROMIUM_PATH
          ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } }
          : {}),
      },
    },
  ],
});

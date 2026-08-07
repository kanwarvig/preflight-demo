import { defineConfig, devices } from "@playwright/test";

const remoteBaseUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: remoteBaseUrl ?? "http://127.0.0.1:3117", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: remoteBaseUrl ? undefined : { command: "npm run dev -- --hostname 127.0.0.1 --port 3117", url: "http://127.0.0.1:3117", reuseExistingServer: !process.env.CI, timeout: 120_000 },
});

import { defineConfig, devices } from "@playwright/test";

const PORT = 4199;
/** Optional: another Chromium build, for machines where Playwright's own is not installed. */
const launchOptions = process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {};
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true };

/** Runs against the production build, so the content security policy is tested too. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3, // kept low on purpose: more can exhaust an 8 GB laptop
  timeout: 25_000,
  expect: { timeout: 6000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", actionTimeout: 6000 },
  webServer: { command: `npm run build && npx vite preview --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: true, timeout: 90_000 },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions } },
    { name: "chromium-phone", use: { ...devices["Desktop Chrome"], ...phone, launchOptions } },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
    { name: "webkit-phone", use: { ...devices["Desktop Safari"], ...phone } },
  ],
});

import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4399";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  updateSnapshots: "none",
  forbidOnly: !!process.env.CI,

  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 5500,
  },

  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1366, height: 830 } } },
    { name: "firefox", use: { browserName: "firefox", viewport: { width: 1024, height: 768 } } },
    {
      name: "phone",
      use: { browserName: "webkit", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],

  webServer: {
    command: "serve .output/public --listen tcp://127.0.0.1:4399 --no-clipboard",
    url: baseURL,
    timeout: 30_000,
    reuseExistingServer: false,
  },
});

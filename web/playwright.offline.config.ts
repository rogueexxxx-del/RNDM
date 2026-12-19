import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.RNDM_OFFLINE_PORT ?? 4174);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("Invalid offline test port");
export default defineConfig({
  testDir: "./tests/offline",
  outputDir: "test-results-offline",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 60000,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, ...devices["Desktop Chrome"] },
  webServer: {
    command: `npx vite build --config tests/offline/vite.config.ts && npx vite preview --config tests/offline/vite.config.ts --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});

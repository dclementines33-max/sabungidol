// Browser tests of the online game: the built site and the room Worker together (wrangler dev), two players.
import { defineConfig, devices } from "@playwright/test";

const PORT = 8791;
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  outputDir: "test-results/.runs",
  timeout: 300_000,
  expect: { timeout: 20_000 },
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: `pnpm build && pnpm exec wrangler dev --port ${PORT}`, url: `http://localhost:${PORT}/api/leaders`, reuseExistingServer: true, timeout: 180_000 },
});

import { defineConfig, devices } from "@playwright/test"

const port = Number(process.env.PORT ?? 3100)
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`
const isCI = Boolean(process.env.CI)
const externalServer = Boolean(process.env.PLAYWRIGHT_BASE_URL)

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  // A cold dev server compiles a route on first visit; give the assertions room.
  expect: { timeout: 15_000 },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Local preview needs Supabase to be unset, so an empty value in the child
  // environment wins over .env.local. Point PLAYWRIGHT_BASE_URL at an already
  // running server to skip this entirely (for example one with real credentials).
  webServer: externalServer
    ? undefined
    : {
        command: `npm run dev -- --port ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
          AUTH_PREVIEW: "1",
          APP_BASE_URL: baseURL,
          API_ORIGIN: process.env.API_ORIGIN ?? "http://127.0.0.1:8000",
          SUPABASE_URL: "",
          SUPABASE_PUBLISHABLE_KEY: "",
        },
      },
})

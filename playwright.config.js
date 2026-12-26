import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  timeout: 90_000, // the 3D page is drawn by the processor here, and one test opens it three times
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1, // one 3D page at a time, so frames stay even
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4180', trace: 'retain-on-failure', launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
  webServer: { command: 'python3 -m http.server 4180 --bind 127.0.0.1', url: 'http://127.0.0.1:4180', reuseExistingServer: false, stderr: 'ignore' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
})

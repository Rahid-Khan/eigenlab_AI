import { defineConfig } from '@playwright/test';

const runningAppUrl = process.env.EIGENLAB_TEST_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: runningAppUrl ?? 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    channel: process.env.EIGENLAB_BROWSER_CHANNEL,
  },
  webServer: runningAppUrl ? undefined : [
    {
      command: (process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python')
        + ' -m uvicorn main:app --host 127.0.0.1 --port 8000',
      cwd: '../backend',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'npm run dev',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});

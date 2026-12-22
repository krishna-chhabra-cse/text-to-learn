import {defineConfig} from '@playwright/test'
export default defineConfig({
 testMatch:'*.spec.mjs',
 forbidOnly:!!process.env.CI,
 workers:3,
 use:{channel:process.env.CI?'chromium':'msedge'},
 webServer:process.env.TEST_URL?undefined:{
  command:'node server.mjs',url:'http://127.0.0.1:48126/status',
  reuseExistingServer:!process.env.CI,timeout:30000
 }
})

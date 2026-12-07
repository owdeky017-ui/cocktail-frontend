import { defineConfig } from '@playwright/test'

export default defineConfig({
    testDir: './e2e',
    timeout: 30000,
    use: {
        baseURL: globalThis.process?.env?.E2E_BASE_URL || 'http://localhost:5173',
        trace: 'on-first-retry',
    },
})
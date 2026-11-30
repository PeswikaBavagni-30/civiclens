import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e", timeout: 90000, workers: 1, use: { baseURL: "http://localhost:5199" },
  webServer: [
    { command: "npm run demo", cwd: "../server", url: "http://localhost:5099/api/health", timeout: 240000, env: { PORT: "5099", EMBEDDINGS: "off", ANTHROPIC_API_KEY: "", NODE_ENV: "test", DEMO_PASSWORD: "Demo@12345", CLIENT_ORIGIN: "http://localhost:5199" } },
    { command: "npx vite --port 5199 --strictPort", url: "http://localhost:5199", env: { API_TARGET: "http://localhost:5099" } },
  ],
});

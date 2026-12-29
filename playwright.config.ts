import { defineConfig } from "@playwright/test";
export default defineConfig({
  // All browser sessions share the same local game database.
  workers: 1,
  testMatch: "**/*.spec.ts",
  timeout: 120000,
  use: { baseURL: "http://127.0.0.1:3217", channel: "msedge" },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3217",
    port: 3217,
    env: {
      APP_MODE: "local",
      ABLY_API_KEY: "",
      QUIZ_DB: "data/test-" + Date.now() + ".sqlite",
    },
  },
});

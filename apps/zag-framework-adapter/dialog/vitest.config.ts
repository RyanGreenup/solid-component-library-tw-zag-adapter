import solidPlugin from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const BROWSER_TESTS = "tests/**/*.browser.test.tsx";

export default defineConfig({
  plugins: [solidPlugin()],
  resolve: {
    conditions: ["development", "browser"],
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          environment: "jsdom",
          exclude: [BROWSER_TESTS],
          include: ["tests/**/*.test.{ts,tsx}"],
          name: "jsdom",
        },
      },
      {
        // Focus, outside presses and nested layers need a real browser.
        extends: true,
        test: {
          browser: {
            enabled: true,
            headless: true,
            instances: [{ browser: "chromium" }],
            provider: playwright(),
          },
          include: [BROWSER_TESTS],
          name: "browser",
        },
      },
    ],
  },
});

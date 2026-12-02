import solidPlugin from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const BROWSER_TESTS = "tests/**/*.browser.test.tsx";
const SERVER_TESTS = "tests/**/*.server.test.tsx";

export default defineConfig({
  plugins: [solidPlugin()],
  resolve: {
    conditions: ["development", "browser"],
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.d.ts", "src/types/**"],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          environment: "jsdom",
          exclude: [BROWSER_TESTS, SERVER_TESTS],
          include: ["tests/**/*.test.{ts,tsx}"],
          name: "jsdom",
        },
      },
      {
        // Real typing, the caret and pointer drags need a real browser.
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
      {
        // Server rendering: Node resolves Solid to its server build, and the
        // plugin compiles modules loaded on the server to SSR output. Not
        // extended, so the root's `browser` condition does not apply.
        extends: false,
        plugins: [solidPlugin()],
        resolve: {
          conditions: ["development", "node"],
        },
        test: {
          environment: "node",
          include: [SERVER_TESTS],
          name: "server",
        },
      },
    ],
  },
});

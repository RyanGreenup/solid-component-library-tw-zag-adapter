import solidPlugin from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [solidPlugin(), tailwindcss()],
  resolve: {
    conditions: ["development", "browser"],
  },
  test: {
    // The tests measure real layout, so they need a real browser.
    browser: {
      enabled: true,
      headless: true,
      instances: [{ browser: "chromium" }],
      provider: playwright(),
    },
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});

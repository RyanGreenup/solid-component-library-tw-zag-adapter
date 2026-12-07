import { solid, vite } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid, vite],
  overrides: [
    {
      // The module-level recorder that these tests share is fixture setup,
      // not test logic.
      files: ["src/**/*.browser.test.tsx"],
      rules: {
        "vitest/require-hook": "off",
      },
    },
  ],
});

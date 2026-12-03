import type { UserConfig } from "vite";

/// <reference types="vitest/config" />
import solid from "@solidjs/vite-plugin";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const storybookDir = fileURLToPath(new URL(".storybook", import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
const config: UserConfig = defineConfig({
  plugins: [
    solid({
      serverFunctions: true,
    }),

    tailwindcss(),
  ],
  server: {
    port: 3000,
  },
  // Not Vite's default 4173. nov-14's showcase app also previews there, and
  // it is a PWA: its service worker keeps serving the nov-14 app on that
  // origin, whose server-function calls this app answers with 404. A fixed
  // port of its own (strict, so it never drifts onto a shared one) keeps the
  // origins apart.
  preview: {
    port: 4183,
    strictPort: true,
  },
  build: {
    target: "esnext",
  },
  test: {
    projects: [
      {
        // Runs the tests for the stories defined in the Storybook config. It
        // loads the Storybook Vite config, not this one: the solid() above
        // must not run here, or JSX is compiled twice.
        extends: "./.storybook/vite.config.ts",
        plugins: [storybookTest({ configDir: storybookDir })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});

// Vite requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

import type { UserConfig } from "vite";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";

const config: UserConfig = defineConfig({
  plugins: [
    // Writes src/routeTree.gen.ts from src/routes; it must come before solid()
    tanstackRouter({ autoCodeSplitting: true, target: "solid" }),
    // Start mode in client rendering: the plugin makes the entries around
    // src/root.tsx and src/document.tsx, so there is no index.html.
    solid({
      start: {
        app: "src/root.tsx",
        document: "src/document.tsx",
      },
    }),
    tailwindcss(),
  ],
  server: {
    port: 3001,
  },
  build: {
    assetsInlineLimit: 0,
    target: "esnext",
  },
});

// Vite requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

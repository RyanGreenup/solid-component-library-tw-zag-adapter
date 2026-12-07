import type { UserConfig } from "vite";

import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Storybook's own Vite config. The app config is not loaded here, so its
// solid() options (server functions) do not apply to stories. Do not add
// solid() here either: `viteFinal` in main.ts adds the Solid 2 compiler.
const config: UserConfig = defineConfig({
  plugins: [tailwindcss()],
});

// Vite requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

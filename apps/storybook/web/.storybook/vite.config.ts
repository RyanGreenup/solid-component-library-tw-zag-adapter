import type { UserConfig } from "vite";

import tailwindcss from "@tailwindcss/vite";
import { LikeC4VitePlugin as likeC4VitePlugin } from "likec4/vite-plugin";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The LikeC4 project the stories of `@ryangreenup/likec4-solid` render. Its
// `name` in likec4.config.json sets the `likec4:webcomponents/workspace` id.
const likeC4Workspace = fileURLToPath(
  new URL("../diagrams/workspace", import.meta.url),
);

// Storybook's own Vite config. The app config is not loaded here, so
// solid() options (server functions) do not apply to stories. Do not add
// solid() here either as `viteFinal` in main.ts adds the Solid 2 compiler.

// Make sure zag adapter components are handled correctly by storybook
const VIA_POPOVER = "@ryangreenup/zag-framework-adapter-popover";
const LIB = `${VIA_POPOVER} > @ryangreenup/zag-framework-adapter-lib`;
const SCROLL_AREA = `${VIA_POPOVER} > @ryangreenup/zag-framework-adapter-scroll-area`;
const VIA_ACCORDION = "@ryangreenup/zag-framework-adapter-accordion";
const ZAG_MACHINES = [
  `${VIA_ACCORDION} > @zag-js/accordion`,
  `${VIA_ACCORDION} > @zag-js/collapsible`,
  "@ryangreenup/zag-framework-adapter-checkbox > @zag-js/checkbox",
  "@ryangreenup/zag-framework-adapter-combobox > @zag-js/combobox",
  `${LIB} > @zag-js/core`,
  `${LIB} > @zag-js/presence`,
  `${LIB} > @zag-js/vanilla`,
  "@ryangreenup/zag-framework-adapter-menu > @zag-js/menu",
  "@ryangreenup/zag-framework-adapter-number-input > @zag-js/number-input",
  `${VIA_POPOVER} > @zag-js/popover`,
  `${SCROLL_AREA} > @zag-js/scroll-area`,
  "@ryangreenup/zag-framework-adapter-segment-group > @zag-js/radio-group",
  "@ryangreenup/zag-framework-adapter-select > @zag-js/select",
];

const config: UserConfig = defineConfig({
  optimizeDeps: { include: ZAG_MACHINES },
  plugins: [
    tailwindcss(),
    likeC4VitePlugin({ workspace: likeC4Workspace, throwIfInvalid: true }),
  ],
});

// Vite requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

import type { StorybookConfig } from "storybook-solidjs-vite";
import type { PluginOption } from "vite";

import solid from "@solidjs/vite-plugin";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Resolves the absolute path of a package.
 * Needed in projects that use Yarn PnP or are set up within a monorepo.
 */
function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

/**
 * Every plugin in a Vite plugin list, with nested lists and promises
 * unwrapped.
 */
async function flattenPlugins(
  plugins: readonly PluginOption[],
): Promise<PluginOption[]> {
  const nested = await Promise.all(
    plugins.map(async (entry) => {
      const plugin = await entry;
      return Array.isArray(plugin) ? flattenPlugins(plugin) : [plugin];
    }),
  );
  return nested.flat();
}

const isSolidCompiler = (plugin: PluginOption): boolean =>
  typeof plugin === "object" &&
  plugin !== null &&
  "name" in plugin &&
  plugin.name === "solid";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    getAbsolutePath("@chromatic-com/storybook"),
    getAbsolutePath("@storybook/addon-vitest"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-docs"),
  ],
  // Exposes `./preset` only through package exports, so a directory path from
  // getAbsolutePath would not resolve
  framework: "storybook-solidjs-vite",
  core: {
    builder: {
      name: "@storybook/builder-vite",
      options: { viteConfigPath: ".storybook/vite.config.ts" },
    },
  },
  // The framework preset can add the Solid 1 compiler, which expects
  // `solid-js/web`. Replace it with the Solid 2 compiler.
  viteFinal: async (viteConfig) => {
    const plugins = await flattenPlugins(viteConfig.plugins ?? []);
    return {
      ...viteConfig,
      plugins: [
        ...plugins.filter((plugin) => !isSolidCompiler(plugin)),
        // The LikeC4 plugin's modules are React components. Left in, Solid's
        // hot reload would wrap them as Solid components.
        solid({ exclude: [/likec4:plugin\//u] }),
      ],
    };
  },
};

// Storybook requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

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
  // This app is on Solid 2; the other Storybook apps in the workspace are on
  // Solid 1. The framework preset, as Storybook loads it, adds the hoisted
  // Solid 1 `vite-plugin-solid` (seen in its pre-bundle list: `solid-js/web`,
  // which Solid 2 does not export). This runs after the preset: it drops every
  // Solid compiler and adds the Solid 2 one, exactly once.
  viteFinal: async (viteConfig) => {
    const plugins = await flattenPlugins(viteConfig.plugins ?? []);
    return {
      ...viteConfig,
      plugins: [
        ...plugins.filter((plugin) => !isSolidCompiler(plugin)),
        solid(),
      ],
    };
  },
};

// Storybook requires a default export for its config file
// oxlint-disable-next-line import/no-default-export
export default config;

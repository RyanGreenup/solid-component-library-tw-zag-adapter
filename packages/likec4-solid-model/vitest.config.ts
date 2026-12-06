import { defineConfig } from "vitest/config";

export default defineConfig({
  // Solid's server build has no reactivity; tests need the browser build.
  resolve: { conditions: ["browser", "development"] },
  ssr: { resolve: { conditions: ["browser", "development"] } },
});

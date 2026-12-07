import { defineConfig } from "tsdown";

export default defineConfig({
  dts: {
    generator: "tsgo",
  },
  // Workspace consumers resolve `development` to the source, so their tests
  // never run against a stale build.
  exports: { devExports: "development" },
});

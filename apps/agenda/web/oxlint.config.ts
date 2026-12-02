import { solid, vite } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid, vite],
  ignorePatterns: ["src/routeTree.gen.ts"],
});

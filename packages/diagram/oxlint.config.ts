import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  // The router is vendored as written; `extends` does not carry the preset's
  // own ignore list over.
  ignorePatterns: ["vendor/**"],
});

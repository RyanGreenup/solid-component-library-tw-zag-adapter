import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  overrides: [
    {
      // One import per icon: the count is the number of node kinds
      files: ["src/icons.ts"],
      rules: { "import/max-dependencies": "off" },
    },
    {
      // Example documents are data
      files: ["examples/*.ts"],
      rules: { "eslint/max-lines": "off" },
    },
  ],
});

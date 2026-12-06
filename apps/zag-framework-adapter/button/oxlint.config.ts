import { solid } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid],
  overrides: [
    {
      // The tests measure real layout, so they load the compiled Tailwind
      // stylesheet with a side-effect import.
      files: ["tests/**"],
      rules: {
        "import/no-unassigned-import": "off",
      },
    },
  ],
});

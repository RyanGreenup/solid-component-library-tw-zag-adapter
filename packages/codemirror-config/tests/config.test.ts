import { language } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";

import { cssVariablesTheme, markdownEditorConfig } from "../src";

describe("markdown editor configuration", () => {
  it(
    "installs Markdown language support as a native extension bundle",
    { timeout: 10_000 },
    () => {
      const editorState = EditorState.create({
        doc: "# Heading",
        extensions: markdownEditorConfig({ vimMode: false }),
      });

      expect(editorState.facet(language)?.name).toBe("markdown");
    },
  );

  it("accepts an explicit theme extension", { timeout: 10_000 }, () => {
    expect(() =>
      EditorState.create({
        extensions: markdownEditorConfig({
          theme: cssVariablesTheme,
          vimMode: false,
        }),
      }),
    ).not.toThrow();
  });
});

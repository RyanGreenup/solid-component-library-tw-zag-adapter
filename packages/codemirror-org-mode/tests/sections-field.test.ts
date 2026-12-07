import { describe, expect, it } from "vitest";

import { parseSections } from "../src/headings";
import { orgSections, sectionsOf } from "../src/sections-field";
import { state } from "./helpers";

describe("sectionsOf", () => {
  it(
    "parses directly when the field is not installed",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\nbody");

      expect(sectionsOf(editorState)).toStrictEqual(parseSections(editorState));
    },
  );

  it(
    "reuses the cached list across transactions that leave the document alone",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\nbody", 0, orgSections());
      const moved = editorState.update({ selection: { anchor: 5 } }).state;

      expect(sectionsOf(moved)).toBe(sectionsOf(editorState));
    },
  );

  it("recomputes when the document changes", { timeout: 10_000 }, () => {
    const editorState = state("# A\nbody", 0, orgSections());
    const edited = editorState.update({
      changes: { from: 8, insert: "\n## B" },
    }).state;

    expect(sectionsOf(edited)).toHaveLength(2);
    expect(sectionsOf(edited)).toStrictEqual(parseSections(edited));
  });
});

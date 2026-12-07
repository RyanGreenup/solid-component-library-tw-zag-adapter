import type { EditorState, TransactionSpec } from "@codemirror/state";

import { describe, expect, it } from "vitest";

import { parseSections } from "../src/headings";
import {
  demoteHeading,
  demoteSubtree,
  insertHeadingAfterSubtree,
  insertHeadingBelow,
  moveSubtreeDown,
  moveSubtreeUp,
  promoteHeading,
  promoteSubtree,
} from "../src/transforms";
import { at, required, state } from "./helpers";

function applied(
  editorState: EditorState,
  spec: TransactionSpec | null,
): string {
  expect(spec).not.toBeNull();

  return editorState.update(spec ?? {}).state.doc.toString();
}

describe("promote and demote", () => {
  const doc = "## Parent\nbody\n### Child\nchild";

  it("shifts only the heading itself", { timeout: 10_000 }, () => {
    const editorState = state(doc);
    const sections = parseSections(editorState);
    const promoted = promoteHeading(at(sections, 0));

    expect(applied(editorState, promoted)).toBe(
      "# Parent\nbody\n### Child\nchild",
    );

    const demoted = demoteHeading(at(sections, 0));

    expect(applied(editorState, demoted)).toBe(
      "### Parent\nbody\n### Child\nchild",
    );
  });

  it("shifts the heading and every descendant", { timeout: 10_000 }, () => {
    const editorState = state(doc);
    const sections = parseSections(editorState);
    const promoted = promoteSubtree(sections, at(sections, 0));

    expect(applied(editorState, promoted)).toBe(
      "# Parent\nbody\n## Child\nchild",
    );

    const demoted = demoteSubtree(sections, at(sections, 0));

    expect(applied(editorState, demoted)).toBe(
      "### Parent\nbody\n#### Child\nchild",
    );
  });

  it(
    "refuses to promote past the shallowest level",
    { timeout: 10_000 },
    () => {
      const sections = parseSections(state("# Top\n## Child"));

      expect(promoteHeading(at(sections, 0))).toBeNull();
      expect(promoteSubtree(sections, at(sections, 0))).toBeNull();
    },
  );

  it("refuses to demote past the deepest level", { timeout: 10_000 }, () => {
    const sections = parseSections(state("###### Deep"));

    expect(demoteHeading(at(sections, 0))).toBeNull();
    expect(demoteSubtree(sections, at(sections, 0))).toBeNull();
  });

  it(
    "refuses a subtree demote when any descendant is already deepest",
    { timeout: 10_000 },
    () => {
      // The parent alone could still be demoted; the subtree as a whole cannot,
      // because that would flatten the parent and child onto the same level.
      const sections = parseSections(state("##### Parent\n###### Child"));

      expect(demoteSubtree(sections, at(sections, 0))).toBeNull();
      expect(demoteHeading(at(sections, 0))).not.toBeNull();
    },
  );
});

describe("moving subtrees", () => {
  it(
    "moves a subtree down past its next sibling as a unit",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\na\n## Child\nc\n# B\nb");
      const sections = parseSections(editorState);
      const movedDown = moveSubtreeDown(editorState, sections, at(sections, 0));

      expect(applied(editorState, movedDown)).toBe(
        "# B\nb\n# A\na\n## Child\nc",
      );
    },
  );

  it(
    "moves a subtree up past its previous sibling",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\na\n# B\nb");
      const sections = parseSections(editorState);
      const movedUp = moveSubtreeUp(editorState, sections, at(sections, 1));

      expect(applied(editorState, movedUp)).toBe("# B\nb\n# A\na");
    },
  );

  it(
    "keeps the cursor at the same offset inside the moved subtree",
    { timeout: 10_000 },
    () => {
      // Cursor sits on the 'a' body line of section A, at offset 4.
      const editorState = state("# A\na\n# B\nb", 4);
      const sections = parseSections(editorState);
      const movedDown = moveSubtreeDown(editorState, sections, at(sections, 0));
      const moved = editorState.update(required(movedDown)).state;

      expect(moved.doc.toString()).toBe("# B\nb\n# A\na");
      expect(moved.selection.main.head).toBe(10);
    },
  );

  it(
    "refuses to move past the ends of the sibling run",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\na\n# B\nb");
      const sections = parseSections(editorState);

      expect(moveSubtreeUp(editorState, sections, at(sections, 0))).toBeNull();
      expect(
        moveSubtreeDown(editorState, sections, at(sections, 1)),
      ).toBeNull();
    },
  );

  it(
    "does not treat a nested heading as a sibling of its parent",
    { timeout: 10_000 },
    () => {
      const editorState = state("# A\n## Child\n# B");
      const sections = parseSections(editorState);

      expect(moveSubtreeUp(editorState, sections, at(sections, 1))).toBeNull();
    },
  );
});

describe("inserting headings", () => {
  it(
    "inserts a sibling right below the current line",
    { timeout: 10_000 },
    () => {
      const editorState = state("# Parent\n## Child\nbody", 12);
      const spec = insertHeadingBelow(editorState, parseSections(editorState));
      const next = editorState.update(spec).state;

      expect(next.doc.toString()).toBe("# Parent\n## Child\n## \nbody");
      expect(next.selection.main.head).toBe(21);
    },
  );

  it(
    "inserts a sibling after the whole enclosing subtree",
    { timeout: 10_000 },
    () => {
      const editorState = state("# Parent\n## Child\nbody", 12);
      const spec = insertHeadingAfterSubtree(
        editorState,
        parseSections(editorState),
      );

      expect(editorState.update(spec).state.doc.toString()).toBe(
        "# Parent\n## Child\nbody\n## ",
      );
    },
  );

  it(
    "falls back to a top-level heading outside any section",
    { timeout: 10_000 },
    () => {
      const editorState = state("plain text");
      const spec = insertHeadingBelow(editorState, parseSections(editorState));

      expect(editorState.update(spec).state.doc.toString()).toBe(
        "plain text\n# ",
      );
    },
  );
});

import type { EditorState } from "@codemirror/state";

import { codeFolding, foldEffect } from "@codemirror/language";
import { describe, expect, it } from "vitest";

import {
  localCycleRanges,
  rangesForPhase,
  subtreeFoldState,
} from "../src/fold-cycle";
import { parseSections } from "../src/headings";
import { at, state } from "./helpers";

interface Range {
  from: number;
  to: number;
}

function foldable(doc: string): EditorState {
  return state(doc, 0, codeFolding());
}

function withFolds(editorState: EditorState, ranges: Range[]): EditorState {
  return editorState.update({
    effects: ranges.map((rng) => foldEffect.of(rng)),
  }).state;
}

describe("rangesForPhase", () => {
  const sections = parseSections(state("# A\nbody\n## B\nb\n# C\nc"));

  it(
    "folds whole top-level subtrees in the overview phase",
    { timeout: 10_000 },
    () => {
      expect(rangesForPhase(sections, "overview")).toStrictEqual([
        { from: at(sections, 0).headingTo, to: at(sections, 0).sectionEnd },
        { from: at(sections, 2).headingTo, to: at(sections, 2).sectionEnd },
      ]);
    },
  );

  it(
    "folds only entry bodies in the contents phase, so every heading stays visible",
    { timeout: 10_000 },
    () => {
      expect(rangesForPhase(sections, "contents")).toStrictEqual(
        sections.map((sec) => ({ from: sec.headingTo, to: sec.bodyEnd })),
      );
    },
  );

  it("folds nothing in the show-all phase", { timeout: 10_000 }, () => {
    expect(rangesForPhase(sections, "showAll")).toStrictEqual([]);
  });

  it(
    "uses the shallowest level present for the overview, not level one",
    { timeout: 10_000 },
    () => {
      const nested = parseSections(state("## A\na\n## B\nb"));

      expect(rangesForPhase(nested, "overview")).toHaveLength(2);
    },
  );
});

describe("subtreeFoldState", () => {
  const doc = "# Parent\nbody\n## Child\nchild";

  it("reports a fresh subtree as shown", { timeout: 10_000 }, () => {
    const editorState = foldable(doc);
    const parent = at(parseSections(editorState), 0);

    expect(subtreeFoldState(editorState, parent)).toBe("shown");
  });

  it("reports a fully collapsed subtree as folded", { timeout: 10_000 }, () => {
    const editorState = foldable(doc);
    const parent = at(parseSections(editorState), 0);
    const folded = withFolds(editorState, [
      { from: parent.headingTo, to: parent.sectionEnd },
    ]);

    expect(subtreeFoldState(folded, parent)).toBe("folded");
  });

  it(
    "reports a partly collapsed subtree as partial",
    { timeout: 10_000 },
    () => {
      const editorState = foldable(doc);
      const parent = at(parseSections(editorState), 0);
      const child = at(parseSections(editorState), 1);
      const folded = withFolds(editorState, [
        { from: child.headingTo, to: child.sectionEnd },
      ]);

      expect(subtreeFoldState(folded, parent)).toBe("partial");
    },
  );
});

describe("localCycleRanges", () => {
  const doc = "# Parent\nbody\n## Child\nchild";

  it("folds the whole subtree first", { timeout: 10_000 }, () => {
    const editorState = foldable(doc);
    const sections = parseSections(editorState);

    expect(
      localCycleRanges(editorState, sections, at(sections, 0)),
    ).toStrictEqual([
      { from: at(sections, 0).headingTo, to: at(sections, 0).sectionEnd },
    ]);
  });

  it(
    "moves from folded to the children view, hiding the body and grandchildren",
    { timeout: 10_000 },
    () => {
      const editorState = foldable(doc);
      const sections = parseSections(editorState);
      const parent = at(sections, 0);
      const child = at(sections, 1);
      const folded = withFolds(editorState, [
        { from: parent.headingTo, to: parent.sectionEnd },
      ]);

      expect(localCycleRanges(folded, sections, parent)).toStrictEqual([
        { from: parent.headingTo, to: parent.bodyEnd },
        { from: child.headingTo, to: child.sectionEnd },
      ]);
    },
  );

  it(
    "skips the children view for a childless entry and shows everything",
    { timeout: 10_000 },
    () => {
      const editorState = foldable("# Only\nbody");
      const sections = parseSections(editorState);
      const folded = withFolds(editorState, [
        { from: at(sections, 0).headingTo, to: at(sections, 0).sectionEnd },
      ]);

      expect(localCycleRanges(folded, sections, at(sections, 0))).toStrictEqual(
        [],
      );
    },
  );

  it(
    "shows everything again from the children view",
    { timeout: 10_000 },
    () => {
      const editorState = foldable(doc);
      const sections = parseSections(editorState);
      const parent = at(sections, 0);
      const child = at(sections, 1);
      const children = withFolds(editorState, [
        { from: parent.headingTo, to: parent.bodyEnd },
        { from: child.headingTo, to: child.sectionEnd },
      ]);

      expect(localCycleRanges(children, sections, parent)).toStrictEqual([]);
    },
  );
});

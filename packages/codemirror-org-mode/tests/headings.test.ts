import { describe, expect, it } from "vitest";

import {
  directChildren,
  headingAt,
  parseSections,
  topLevel,
} from "../src/headings";
import { at, state } from "./helpers";

describe("parseSections", () => {
  it(
    "finds no sections in a document without headings",
    { timeout: 10_000 },
    () => {
      expect(parseSections(state("just text\nmore text"))).toStrictEqual([]);
    },
  );

  it(
    "separates an entry body from its whole subtree",
    { timeout: 10_000 },
    () => {
      // '# A' 0-3, '' 4, '## B' 5-9, 'text' 10-14, '# C' 15-18
      const sections = parseSections(state("# A\n\n## B\ntext\n# C"));

      expect(sections).toStrictEqual([
        { bodyEnd: 4, headingFrom: 0, headingTo: 3, level: 1, sectionEnd: 14 },
        { bodyEnd: 14, headingFrom: 5, headingTo: 9, level: 2, sectionEnd: 14 },
        {
          bodyEnd: 18,
          headingFrom: 15,
          headingTo: 18,
          level: 1,
          sectionEnd: 18,
        },
      ]);
    },
  );

  it(
    "runs a trailing section to the end of the document",
    { timeout: 10_000 },
    () => {
      const only = at(parseSections(state("# A\nbody")), 0);

      expect(only.bodyEnd).toBe(8);
      expect(only.sectionEnd).toBe(8);
    },
  );

  it("rejects text that only looks like a heading", { timeout: 10_000 }, () => {
    // A hash run needs whitespace or end-of-line after it, and caps at six.
    expect(
      parseSections(state("#hashtag\n####### deep\n   # indented")),
    ).toStrictEqual([]);
  });

  it("accepts a bare hash run as an empty heading", { timeout: 10_000 }, () => {
    expect(parseSections(state("#")).map((sec) => sec.level)).toStrictEqual([
      1,
    ]);
    expect(
      parseSections(state("###### six")).map((sec) => sec.level),
    ).toStrictEqual([6]);
  });
});

describe("headingAt", () => {
  const sections = parseSections(state("# A\nbody\n## B\nb"));

  it(
    "matches anywhere on the heading line, including both ends",
    { timeout: 10_000 },
    () => {
      expect(headingAt(sections, 0)?.level).toBe(1);
      expect(headingAt(sections, 3)?.level).toBe(1);
      expect(headingAt(sections, 9)?.level).toBe(2);
    },
  );

  it("returns null in body text", { timeout: 10_000 }, () => {
    expect(headingAt(sections, 5)).toBeNull();
  });
});

describe("directChildren", () => {
  it("skips grandchildren", { timeout: 10_000 }, () => {
    const sections = parseSections(state("# A\n## B\n### C\n## D"));
    const parent = at(sections, 0);

    expect(
      directChildren(sections, parent).map((sec) => sec.headingFrom),
    ).toStrictEqual([4, 15]);
  });

  it("treats a skipped level as a direct child", { timeout: 10_000 }, () => {
    const sections = parseSections(state("## A\n#### B"));

    expect(
      directChildren(sections, at(sections, 0)).map((sec) => sec.level),
    ).toStrictEqual([4]);
  });

  it("returns nothing for a leaf section", { timeout: 10_000 }, () => {
    const sections = parseSections(state("# A\nbody"));

    expect(directChildren(sections, at(sections, 0))).toStrictEqual([]);
  });
});

describe("topLevel", () => {
  it("reports the shallowest level present", { timeout: 10_000 }, () => {
    const sections = parseSections(state("### A\n## B\n### C"));

    expect(topLevel(sections)).toBe(2);
  });

  it(
    "falls back to the deepest level when there are no sections",
    { timeout: 10_000 },
    () => {
      expect(topLevel([])).toBe(6);
    },
  );
});

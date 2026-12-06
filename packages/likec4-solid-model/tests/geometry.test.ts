import { describe, expect, it, vi } from "vitest";

import {
  neighborhood,
  paddedViewBox,
  paintOrder,
  splinePath,
  truncate,
} from "../src/geometry";

vi.setConfig({ testTimeout: 5000 });

describe("splinePath", () => {
  it("draws one cubic segment per three points after the start", () => {
    const path = splinePath([
      [0, 0],
      [10, 0],
      [20, 10],
      [30, 10],
      [40, 10],
      [50, 20],
      [60, 20],
    ]);

    expect(path).toBe("M 0,0 C 10,0 20,10 30,10 C 40,10 50,20 60,20");
  });

  it("falls back to straight lines when the points are not a cubic spline", () => {
    expect(
      splinePath([
        [0, 0],
        [5, 5],
      ]),
    ).toBe("M 0,0 L 5,5");
  });

  it("rounds coordinates to one decimal", () => {
    expect(splinePath([[1.234, 5.678]])).toBe("M 1.2,5.7");
  });

  it("returns an empty path without points", () => {
    expect(splinePath([])).toBe("");
  });
});

describe("paddedViewBox", () => {
  it("adds the padding on every side", () => {
    expect(paddedViewBox({ x: 10, y: 20, width: 100, height: 50 }, 5)).toBe(
      "5 15 110 60",
    );
  });
});

describe("paintOrder", () => {
  it("puts containers before nested nodes and keeps order within a level", () => {
    const nodes = [
      { id: "a.child", level: 1 },
      { id: "a", level: 0 },
      { id: "b.child", level: 1 },
    ];

    expect(paintOrder(nodes).map((node) => node.id)).toStrictEqual([
      "a",
      "a.child",
      "b.child",
    ]);
  });
});

describe("neighborhood", () => {
  const edges = [
    { id: "e1", source: "a", target: "b" },
    { id: "e2", source: "c", target: "a" },
    { id: "e3", source: "c", target: "d" },
  ];

  it("collects edges and endpoints on either side of the start nodes", () => {
    const result = neighborhood(edges, new Set(["a"]));

    expect([...result.edges]).toStrictEqual(["e1", "e2"]);
    expect([...result.nodes].toSorted()).toStrictEqual(["a", "b", "c"]);
  });

  it("is empty for an empty start set", () => {
    const result = neighborhood(edges, new Set());

    expect(result.edges.size).toBe(0);
    expect(result.nodes.size).toBe(0);
  });
});

describe("truncate", () => {
  it("keeps text that fits", () => {
    expect(truncate("short", 10)).toBe("short");
  });

  it("marks the cut with three periods within the budget", () => {
    expect(truncate("createCliCommand", 8)).toBe("creat...");
  });

  it("cuts without a marker when the budget is too small for one", () => {
    expect(truncate("abcdef", 2)).toBe("ab");
  });
});

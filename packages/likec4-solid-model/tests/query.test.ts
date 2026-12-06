import { describe, expect, it, vi } from "vitest";

import { countByKind, NO_KIND } from "../src/query";

vi.setConfig({ testTimeout: 5000 });

describe("countByKind", () => {
  it("counts kinds, most common first and then by name", () => {
    const items = [
      { kind: "symbol" },
      { kind: "sourcefile" },
      { kind: "symbol" },
      { kind: undefined },
      { kind: "alpha" },
    ];

    expect(countByKind(items)).toStrictEqual([
      { kind: "symbol", count: 2 },
      { kind: NO_KIND, count: 1 },
      { kind: "alpha", count: 1 },
      { kind: "sourcefile", count: 1 },
    ]);
  });
});

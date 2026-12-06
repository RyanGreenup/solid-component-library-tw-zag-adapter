import { describe, expect, it, vi } from "vitest";

import type { ArchitectureInput } from "../src";

import { atlas, docsPlatform } from "../examples";
import { architectureJsonSchema, parseArchitecture } from "../src";

vi.setConfig({ testTimeout: 5000 });

const MINIMAL: ArchitectureInput = {
  nodes: [
    { description: "A", id: "a", kind: "service", name: "A" },
    { description: "B", id: "b", kind: "database", name: "B" },
  ],
  relationships: [{ id: "a-b", kind: "reads", source: "a", target: "b" }],
  schemaVersion: "1.0",
  system: {
    context: { domain: "Test" },
    description: "Test",
    id: "t",
    name: "T",
  },
  views: [
    { id: "v", lanes: [{ name: "All", nodeIds: ["a", "b"] }], name: "V" },
  ],
};

const issues = (input: unknown): { message: string; path: PropertyKey[] }[] => {
  const result = parseArchitecture(input);
  return result.success
    ? []
    : result.error.issues.map(({ message, path }) => ({ message, path }));
};

describe("parseArchitecture", () => {
  it("accepts the examples and fills in defaults", () => {
    const result = parseArchitecture(MINIMAL);

    expect(issues(atlas)).toStrictEqual([]);
    expect(issues(docsPlatform)).toStrictEqual([]);
    expect(result.data?.views[0]?.layout).toBe("swimlane");
    expect(result.data?.nodes[0]?.technologies).toStrictEqual([]);
  });

  it("rejects unknown properties", () => {
    expect(issues({ ...MINIMAL, colour: "red" })[0]?.message).toMatch(
      /colour/u,
    );
  });

  it("reports every unknown reference with its path", () => {
    expect(
      issues({
        ...MINIMAL,
        relationships: [{ id: "a-x", kind: "reads", source: "a", target: "x" }],
        views: [
          {
            detailIds: ["y"],
            id: "v",
            lanes: [{ name: "All", nodeIds: ["a", "z"] }],
            name: "V",
          },
        ],
      }),
    ).toStrictEqual([
      { message: "Unknown id: x", path: ["relationships", 0, "target"] },
      {
        message: "Unknown id: z",
        path: ["views", 0, "lanes", 0, "nodeIds", 1],
      },
      { message: "Unknown id: y", path: ["views", 0, "detailIds", 0] },
    ]);
  });

  it("reports duplicates, double placement and containment cycles", () => {
    const messages = issues({
      ...MINIMAL,
      nodes: [
        {
          description: "A",
          id: "a",
          kind: "service",
          name: "A",
          parentId: "b",
        },
        {
          description: "B",
          id: "b",
          kind: "service",
          name: "B",
          parentId: "a",
        },
        { description: "C", id: "c", kind: "service", name: "C" },
        { description: "C", id: "c", kind: "service", name: "C" },
      ],
      views: [
        {
          id: "v",
          lanes: [
            { name: "1", nodeIds: ["a"] },
            { name: "2", nodeIds: ["a"] },
          ],
          name: "V",
        },
      ],
    }).map(({ message }) => message);

    expect(messages).toContain("Duplicate id: c");
    expect(messages).toContain("Containment cycle through a");
    expect(messages).toContain("Node already placed: a");
    expect(messages).toContain("A child node is placed with its parent: a");
  });

  it("needs lanes for a swimlane view only", () => {
    expect(
      issues({ ...MINIMAL, views: [{ id: "v", name: "V" }] }),
    ).toStrictEqual([
      {
        message: "A swimlane view needs at least one lane",
        path: ["views", 0, "lanes"],
      },
    ]);
    expect(
      issues({
        ...MINIMAL,
        views: [{ id: "v", layout: "layered", name: "V" }],
      }),
    ).toStrictEqual([]);
  });
});

describe("architectureJsonSchema", () => {
  it("describes the input as draft 2020-12", () => {
    const schema = architectureJsonSchema();

    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.required).toStrictEqual([
      "nodes",
      "schemaVersion",
      "system",
      "views",
    ]);
  });
});

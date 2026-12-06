import type { ElkNode } from "@ryangreenup/diagram";

import { edgePoints, flatten, runLayout } from "@ryangreenup/diagram";
import { describe, expect, it, vi } from "vitest";

import type { Architecture } from "../src";

import { atlas, docsPlatform } from "../examples";
import { buildViewModel, parseArchitecture, stretchLanes } from "../src";

vi.setConfig({ testTimeout: 10_000 });

const parse = (input: unknown): Architecture => {
  const result = parseArchitecture(input);
  if (!result.success) {
    throw result.error;
  }
  return result.data;
};

const ATLAS = parse(atlas);
const DOCS = parse(docsPlatform);
const ONE_LANE = parse({
  ...atlas,
  views: [
    {
      id: "one",
      lanes: [{ name: "Only", nodeIds: ["web", "gateway"] }],
      name: "One",
    },
  ],
});

/** Absolute positions of every node and edge point except the lanes. */
const positions = (root: ElkNode): Map<string, string> => {
  const { edges, groups, leaves } = flatten(root);
  const nodes = [...groups, ...leaves]
    .filter((placed) => !placed.node.id.startsWith("lane:"))
    .map((placed): [string, string] => [
      placed.node.id,
      `${String(placed.x)},${String(placed.y)}`,
    ]);
  const points = edges.map((placed): [string, string] => [
    placed.edge.id,
    JSON.stringify(edgePoints(placed)),
  ]);
  return new Map([...nodes, ...points]);
};

const laneBoxes = (root: ElkNode): Set<string> =>
  new Set(
    (root.children ?? []).map(
      (lane) => `${String(lane.x)}/${String(lane.width)}`,
    ),
  );

describe("buildViewModel", () => {
  it("makes one ordered lane per row, with children nested in their parent", () => {
    const { graph, compound } = buildViewModel(ATLAS, "overview");

    expect(graph.children?.map((lane) => lane.id)).toStrictEqual([
      "lane:0",
      "lane:1",
      "lane:2",
      "lane:3",
      "lane:4",
      "lane:5",
    ]);
    expect(
      graph.children?.[2]?.layoutOptions?.["elk.partitioning.partition"],
    ).toBe("2");
    expect(
      graph.children?.[2]?.children?.[0]?.children?.map((node) => node.id),
    ).toStrictEqual(["trending", "experiments", "ranking", "kgat"]);
    expect([...compound]).toStrictEqual(["recommendations", "refresh"]);
  });

  it("numbers the detail nodes in view order", () => {
    const { cards } = buildViewModel(ATLAS, "overview");

    expect(cards.get("gateway")?.number).toBe(1);
    expect(cards.get("redis")?.number).toBe(4);
    expect(cards.get("postgres")?.number).toBeUndefined();
  });

  it("nests boundaries in a layered view", () => {
    const { graph } = buildViewModel(DOCS);
    const pod = graph.children?.find((child) => child.id === "boundary:pod");

    expect(pod?.children?.slice(0, 2).map((child) => child.id)).toStrictEqual([
      "boundary:sync-plane",
      "boundary:local-state",
    ]);
  });

  it("leaves out relationships to nodes the view does not show", () => {
    const { graph } = buildViewModel(ONE_LANE);

    expect(graph.edges?.map((edge) => edge.id)).toStrictEqual(["web-gateway"]);
  });
});

describe("stretchLanes", () => {
  it("gives every lane the same width and keeps nodes and edges in place", async () => {
    const laidOut = await runLayout(buildViewModel(ATLAS, "overview").graph);
    const before = positions(laidOut);

    expect(laneBoxes(laidOut).size).toBeGreaterThan(1);

    stretchLanes(laidOut);

    expect(laneBoxes(laidOut).size).toBe(1);
    expect(positions(laidOut)).toStrictEqual(before);
  });
});

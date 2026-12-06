import type {
  ElkExtendedEdge,
  ElkLayouter,
  ElkNode,
} from "@ryangreenup/diagram";

import { runLayout } from "@ryangreenup/diagram";

import { LANE_PREFIX } from "./view-model";

type Axis = "x" | "y";

interface Shift {
  axis: Axis;
  by: number;
}

const SIZE: Record<Axis, "height" | "width"> = { x: "width", y: "height" };

const edgesIn = (node: ElkNode): ElkExtendedEdge[] => [
  ...(node.edges ?? []),
  ...(node.children ?? []).flatMap((child) => edgesIn(child)),
];

function shiftEdge(edge: ElkExtendedEdge, shift: Shift): void {
  const { axis, by } = shift;
  for (const section of edge.sections ?? []) {
    for (const point of [
      section.startPoint,
      ...(section.bendPoints ?? []),
      section.endPoint,
    ]) {
      point[axis] += by;
    }
  }
  for (const label of edge.labels ?? []) {
    label[axis] = (label[axis] ?? 0) + by;
  }
}

/**
 * Gives every lane the full width of the diagram (the full height in a
 * left-right view), so the lanes read as rows. Lane contents keep their
 * absolute positions. Changes `root` in place.
 *
 * @param root - A laid-out graph whose top-level lanes have `lane:` ids.
 * @returns `root`.
 */
function stretchLanes(root: ElkNode): ElkNode {
  const lanes = (root.children ?? []).filter((child) =>
    child.id.startsWith(LANE_PREFIX),
  );
  const axis: Axis =
    root.layoutOptions?.["elk.direction"] === "RIGHT" ? "y" : "x";
  const size = SIZE[axis];
  const start = Math.min(...lanes.map((lane) => lane[axis] ?? 0));
  const end = Math.max(
    ...lanes.map((lane) => (lane[axis] ?? 0) + (lane[size] ?? 0)),
  );
  const edges = edgesIn(root);
  for (const lane of lanes) {
    const shift = { axis, by: (lane[axis] ?? 0) - start };
    lane[axis] = start;
    lane[size] = end - start;
    for (const child of lane.children ?? []) {
      child[axis] = (child[axis] ?? 0) + shift.by;
    }
    for (const edge of edges.filter((e) => e.container === lane.id)) {
      shiftEdge(edge, shift);
    }
  }
  return root;
}

/**
 * An ELK layouter that stretches the lanes of each layout it returns.
 *
 * @param elk - The ELK instance to lay out with; the bundled build by default.
 * @returns The layouter, for the `elk` prop of `Diagram`.
 */
function laneLayouter(elk?: ElkLayouter): ElkLayouter {
  return {
    layout: async (graph, args) => {
      const laidOut = await runLayout(graph, args?.layoutOptions, elk);
      return stretchLanes(laidOut);
    },
  };
}

export { laneLayouter, stretchLanes };

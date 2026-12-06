import type { ElkExtendedEdge, ElkNode } from "elkjs/lib/elk-api";

import type { Box, Pt } from "./geometry";

/** A laid-out node with its absolute position. */
interface Placed extends Box {
  /** Nesting level; a child of the root is at 0. */
  depth: number;
  node: ElkNode;
}

/** A laid-out edge with the absolute origin its sections are relative to. */
interface PlacedEdge {
  edge: ElkExtendedEdge;
  ox: number;
  oy: number;
}

/** A laid-out graph as flat lists in absolute coordinates. */
interface Flat {
  edges: PlacedEdge[];
  /** Nodes with children, parents before their children. */
  groups: Placed[];
  leaves: Placed[];
}

/** A labelled box drawn behind a set of top-level nodes. */
interface Band {
  label: string;
  nodeIds: string[];
}

/** A band resolved to the box that surrounds its nodes. */
interface BandBox extends Box {
  label: string;
}

const BAND_PAD = 16;
const BAND_HEAD = 28;
const ORIGIN: Pt = { x: 0, y: 0 };

const hasChildren = (node: ElkNode): boolean =>
  node.children !== undefined && node.children.length > 0;

/**
 * Converts a laid-out graph to absolute coordinates. ELK positions a child
 * relative to its parent, and an edge relative to its `container`.
 *
 * @param root - The graph ELK returned.
 * @returns The leaves, groups and edges of the graph.
 */
function flatten(root: ElkNode): Flat {
  const out: Flat = { edges: [], groups: [], leaves: [] };
  const origins = new Map<string, Pt>([[root.id, ORIGIN]]);
  const walk = (parent: ElkNode, origin: Pt, depth: number): void => {
    for (const node of parent.children ?? []) {
      const at = { x: origin.x + (node.x ?? 0), y: origin.y + (node.y ?? 0) };
      origins.set(node.id, at);
      (hasChildren(node) ? out.groups : out.leaves).push({
        ...at,
        depth,
        height: node.height ?? 0,
        node,
        width: node.width ?? 0,
      });
      walk(node, at, depth + 1);
    }
  };
  walk(root, ORIGIN, 0);
  const collect = (node: ElkNode): void => {
    for (const edge of node.edges ?? []) {
      const origin = origins.get(edge.container ?? node.id) ?? ORIGIN;
      out.edges.push({ edge, ox: origin.x, oy: origin.y });
    }
    for (const child of node.children ?? []) {
      collect(child);
    }
  };
  collect(root);
  return out;
}

/**
 * The polylines of a laid-out edge, one per section.
 *
 * @param placed - The edge and its origin.
 * @returns The points of each section, in absolute coordinates.
 */
function edgePoints(placed: PlacedEdge): Pt[][] {
  return (placed.edge.sections ?? []).map((section) =>
    [section.startPoint, ...(section.bendPoints ?? []), section.endPoint].map(
      (point) => ({ x: point.x + placed.ox, y: point.y + placed.oy }),
    ),
  );
}

/**
 * The SVG path data of a list of polylines.
 *
 * @param lines - The polylines.
 * @returns The `d` attribute that draws them.
 */
function polylinePath(lines: readonly (readonly Pt[])[]): string {
  return lines
    .map((points) =>
      points
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"}${String(point.x)},${String(point.y)}`,
        )
        .join(" "),
    )
    .join(" ");
}

/**
 * The SVG path data of a laid-out edge.
 *
 * @param placed - The edge and its origin.
 * @returns The `d` attribute that draws the edge.
 */
function edgePath(placed: PlacedEdge): string {
  return polylinePath(edgePoints(placed));
}

/**
 * The box around each band's nodes, with room for the band label above them.
 * A band with no node in the graph is left out.
 *
 * @param root - The graph ELK returned; bands group its top-level nodes.
 * @param bands - The bands to resolve.
 * @returns One box per band that has nodes.
 */
function bandBoxes(root: ElkNode, bands: readonly Band[]): BandBox[] {
  const byId = new Map(root.children?.map((node) => [node.id, node]));
  return bands.flatMap((band) => {
    const nodes = band.nodeIds.flatMap((id) => byId.get(id) ?? []);
    if (nodes.length === 0) {
      return [];
    }
    const left = Math.min(...nodes.map((node) => node.x ?? 0)) - BAND_PAD;
    const top =
      Math.min(...nodes.map((node) => node.y ?? 0)) - BAND_PAD - BAND_HEAD;
    const right =
      Math.max(...nodes.map((node) => (node.x ?? 0) + (node.width ?? 0))) +
      BAND_PAD;
    const bottom =
      Math.max(...nodes.map((node) => (node.y ?? 0) + (node.height ?? 0))) +
      BAND_PAD;
    return [
      {
        height: bottom - top,
        label: band.label,
        width: right - left,
        x: left,
        y: top,
      },
    ];
  });
}

export { bandBoxes, edgePath, edgePoints, flatten, polylinePath };
export type { Band, BandBox, Flat, Placed, PlacedEdge };

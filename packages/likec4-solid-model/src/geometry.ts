const DECIMALS = 10;
const POINTS_PER_SEGMENT = 3;

/** A point as LikeC4 layouts store it: `[x, y]`. */
type Point = readonly [x: number, y: number];

/** An axis-aligned box in diagram coordinates. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The node fields the diagram renderer reads. Nodes of a layouted LikeC4
 * view, such as `viewModel.$layouted.nodes`, match it.
 */
interface DiagramNodeShape extends Box {
  readonly id: string;
  readonly title: string;
  readonly kind: string;
  readonly color: string;
  /** Nesting level; top-level nodes have level 0. */
  readonly level: number;
  readonly children: readonly string[];
  /** Fully qualified name of the model element, absent for groups. */
  readonly modelRef?: string;
  readonly technology?: string | null;
}

/** The edge fields the diagram renderer reads. */
interface DiagramEdgeShape {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label: string | null;
  /** Graphviz spline: a start point, then three points per cubic segment. */
  readonly points: readonly Point[];
  readonly labelBBox?: Box | null;
}

/** A layouted view as the diagram renderer reads it. */
interface DiagramShape {
  readonly bounds: Box;
  readonly nodes: readonly DiagramNodeShape[];
  readonly edges: readonly DiagramEdgeShape[];
}

/** Nodes and edges that touch a node, for highlighting. */
interface Neighborhood {
  readonly nodes: ReadonlySet<string>;
  readonly edges: ReadonlySet<string>;
}

function formatPoint(point: Point): string {
  const [x, y] = point;
  return `${Math.round(x * DECIMALS) / DECIMALS},${Math.round(y * DECIMALS) / DECIMALS}`;
}

/**
 * Converts edge points to an SVG path. Points that form a Graphviz cubic
 * spline become `C` segments; any other count becomes straight lines.
 * @param points - The edge points, starting at the source.
 * @returns The SVG path data, or an empty string when there are no points.
 */
function splinePath(points: readonly Point[]): string {
  const [start, ...rest] = points;
  if (start === undefined) {
    return "";
  }
  const commands = [`M ${formatPoint(start)}`];
  if (rest.length % POINTS_PER_SEGMENT !== 0) {
    for (const point of rest) {
      commands.push(`L ${formatPoint(point)}`);
    }
    return commands.join(" ");
  }
  for (let index = 0; index < rest.length; index += POINTS_PER_SEGMENT) {
    const segment = rest
      .slice(index, index + POINTS_PER_SEGMENT)
      .map((point) => formatPoint(point));
    commands.push(`C ${segment.join(" ")}`);
  }
  return commands.join(" ");
}

/**
 * Builds an SVG `viewBox` around a box with even padding.
 * @param bounds - The diagram bounds.
 * @param padding - Space to add on every side.
 * @returns The `viewBox` attribute value.
 */
function paddedViewBox(bounds: Readonly<Box>, padding: number): string {
  return [
    bounds.x - padding,
    bounds.y - padding,
    bounds.width + padding * 2,
    bounds.height + padding * 2,
  ].join(" ");
}

/**
 * Orders nodes so that containers paint before the nodes nested in them.
 * @param nodes - The view's nodes.
 * @returns A new array ordered by nesting level, stable within a level.
 */
function paintOrder<T extends Pick<DiagramNodeShape, "level">>(
  nodes: readonly T[],
): T[] {
  return nodes.toSorted((a, b) => a.level - b.level);
}

/**
 * Finds the edges attached to a set of nodes and the nodes at their other
 * ends.
 * @param edges - The view's edges.
 * @param nodeIds - The nodes to start from.
 * @returns The attached edges and their endpoints, including the start nodes.
 */
function neighborhood(
  edges: readonly Pick<DiagramEdgeShape, "id" | "source" | "target">[],
  nodeIds: ReadonlySet<string>,
): Neighborhood {
  const nodes = new Set(nodeIds);
  const edgeIds = new Set<string>();
  for (const edge of edges) {
    if (nodeIds.has(edge.source) || nodeIds.has(edge.target)) {
      edgeIds.add(edge.id);
      nodes.add(edge.source);
      nodes.add(edge.target);
    }
  }
  return { nodes, edges: edgeIds };
}

/**
 * Shortens text to a character budget, marking the cut with three periods.
 * @param text - The text to fit.
 * @param maxChars - The most characters to keep, including the marker.
 * @returns The text, shortened when it is longer than the budget.
 */
function truncate(text: string, maxChars: number): string {
  const marker = "...";
  if (text.length <= maxChars) {
    return text;
  }
  if (maxChars <= marker.length) {
    return text.slice(0, Math.max(0, maxChars));
  }
  return `${text.slice(0, maxChars - marker.length)}${marker}`;
}

export { neighborhood, paddedViewBox, paintOrder, splinePath, truncate };
export type {
  Box,
  DiagramEdgeShape,
  DiagramNodeShape,
  DiagramShape,
  Neighborhood,
  Point,
};

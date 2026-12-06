import type { ElkExtendedEdge, ElkNode } from "@ryangreenup/diagram";

import type { Card } from "./cards";
import type {
  ArchBoundary,
  Architecture,
  ArchNode,
  ArchRelationship,
  ArchView,
} from "./schema";
import type { Category } from "./semantics";

import { compoundCard, leafCard, wrap } from "./cards";
import { BOUNDARY, COMPOUND, EDGE_LABEL, LANE, SPACING } from "./constants";
import { CATEGORY_OF, dominantCategory } from "./semantics";

/** A container drawn behind nodes: a lane or a boundary. */
interface Region {
  category: Category | undefined;
  descriptionLines: string[];
  kind: "boundary" | "lane";
  name: string;
}

/** Everything a view's renderers look up, keyed by ELK element id. */
interface ViewModel {
  cards: Map<string, Card>;
  /** Nodes with children in the view, drawn as containers. */
  compound: Set<string>;
  doc: Architecture;
  graph: ElkNode;
  nodes: Map<string, ArchNode>;
  regions: Map<string, Region>;
  relationships: Map<string, ArchRelationship>;
  /** Ids of the nodes the view shows. */
  shown: Set<string>;
  view: ArchView;
}

const LANE_PREFIX = "lane:";
const BOUNDARY_PREFIX = "boundary:";

interface Builder {
  children: Map<string, ArchNode[]>;
  doc: Architecture;
  model: ViewModel;
}

const padding = (top: number, side: number, left = side): string =>
  `[top=${String(top)},left=${String(left)},bottom=${String(side)},right=${String(side)}]`;

// Leaf ids under a node, the node included
function subtreeKinds(builder: Builder, node: ArchNode): ArchNode["kind"][] {
  const kids = builder.children.get(node.id) ?? [];
  return [node.kind, ...kids.flatMap((kid) => subtreeKinds(builder, kid))];
}

function nodeElement(builder: Builder, node: ArchNode): ElkNode {
  const { model } = builder;
  const kids = builder.children.get(node.id) ?? [];
  const number = model.view.detailIds.indexOf(node.id);
  const shownNumber = number === -1 ? undefined : number + 1;
  model.shown.add(node.id);
  if (kids.length === 0) {
    const card = leafCard(node, shownNumber);
    model.cards.set(node.id, card);
    return { height: card.height, id: node.id, width: card.width };
  }
  const card = compoundCard(node, shownNumber);
  model.cards.set(node.id, card);
  model.compound.add(node.id);
  return {
    children: kids.map((kid) => nodeElement(builder, kid)),
    id: node.id,
    layoutOptions: {
      "elk.nodeSize.constraints": "MINIMUM_SIZE",
      "elk.nodeSize.minimum": `(${String(card.width)},${String(card.height)})`,
      "elk.padding": padding(COMPOUND.header, COMPOUND.inset),
    },
  };
}

interface BoundaryContent {
  boundary: ArchBoundary;
  children: ElkNode[];
  /** Kinds of every node inside, for the boundary's colour. */
  kinds: readonly ArchNode["kind"][];
}

function boundaryElement(builder: Builder, content: BoundaryContent): ElkNode {
  const { boundary, children, kinds } = content;
  const id = `${BOUNDARY_PREFIX}${boundary.id}`;
  builder.model.regions.set(id, {
    category: dominantCategory(kinds),
    descriptionLines: [],
    kind: "boundary",
    name: boundary.name,
  });
  return {
    children,
    id,
    layoutOptions: { "elk.padding": padding(BOUNDARY.header, BOUNDARY.inset) },
  };
}

// Top-level nodes of a lane, wrapped in their boundary when every node of
// that boundary sits in this lane
function laneChildren(
  builder: Builder,
  members: readonly ArchNode[],
): ElkNode[] {
  const { doc } = builder;
  const out: ElkNode[] = [];
  const wrapped = new Set<string>();
  for (const node of members) {
    const boundary = doc.boundaries.find((b) => b.id === node.boundaryId);
    const inBoundary = doc.nodes.filter(
      (other) => boundary !== undefined && other.boundaryId === boundary.id,
    );
    const contained = inBoundary.every((other) => members.includes(other));
    if (boundary === undefined || !contained) {
      out.push(nodeElement(builder, node));
    } else if (!wrapped.has(boundary.id)) {
      wrapped.add(boundary.id);
      const elements = inBoundary.map((other) => nodeElement(builder, other));
      const kinds = inBoundary.flatMap((other) => subtreeKinds(builder, other));
      out.push(
        boundaryElement(builder, { boundary, children: elements, kinds }),
      );
    }
  }
  return out;
}

function swimlaneChildren(builder: Builder): ElkNode[] {
  const { doc, model } = builder;
  const byId = new Map(doc.nodes.map((node) => [node.id, node]));
  const topDown = model.view.direction === "top-down";
  return model.view.lanes.flatMap((lane, index) => {
    const members = lane.nodeIds.flatMap((id) => byId.get(id) ?? []);
    if (members.length === 0) {
      return [];
    }
    const id = `${LANE_PREFIX}${String(index)}`;
    model.regions.set(id, {
      category: dominantCategory(members.map((node) => node.kind)),
      descriptionLines: wrap(
        lane.description ?? "",
        LANE.descriptionChars,
        LANE.descriptionLines,
      ),
      kind: "lane",
      name: lane.name,
    });
    return [
      {
        children: laneChildren(builder, members),
        id,
        layoutOptions: {
          "elk.padding": topDown
            ? padding(LANE.inset, LANE.inset, LANE.labelWidth)
            : padding(LANE.labelHeight, LANE.inset),
          "elk.partitioning.partition": String(index),
        },
      },
    ];
  });
}

function layeredChildren(builder: Builder, parentId?: string): ElkNode[] {
  const { doc } = builder;
  const boundaries = doc.boundaries.flatMap((boundary) => {
    if (boundary.parentId !== parentId) {
      return [];
    }
    const children = layeredChildren(builder, boundary.id);
    const members = doc.nodes.filter((node) => node.boundaryId === boundary.id);
    const kinds = members.flatMap((node) => subtreeKinds(builder, node));
    return children.length === 0
      ? []
      : [boundaryElement(builder, { boundary, children, kinds })];
  });
  const nodes = doc.nodes
    .filter(
      (node) => node.parentId === undefined && node.boundaryId === parentId,
    )
    .map((node) => nodeElement(builder, node));
  return [...boundaries, ...nodes];
}

function edgeElement(edge: ArchRelationship): ElkExtendedEdge {
  const text = edge.label;
  return {
    id: edge.id,
    sources: [edge.source],
    targets: [edge.target],
    ...(text === undefined
      ? {}
      : {
          labels: [
            {
              height: EDGE_LABEL.height,
              text,
              width: text.length * EDGE_LABEL.charWidth + EDGE_LABEL.padX * 2,
            },
          ],
        }),
  };
}

function rootOptions(view: ArchView): Record<string, string> {
  return {
    "elk.algorithm": "layered",
    "elk.direction": view.direction === "top-down" ? "DOWN" : "RIGHT",
    "elk.edgeRouting": "ORTHOGONAL",
    "elk.hierarchyHandling": "INCLUDE_CHILDREN",
    "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
    "elk.layered.spacing.edgeNodeBetweenLayers": SPACING.edgeNode,
    "elk.layered.spacing.nodeNodeBetweenLayers": SPACING.betweenLayers,
    "elk.padding": SPACING.padding,
    "elk.partitioning.activate": String(view.layout === "swimlane"),
    "elk.spacing.edgeEdge": SPACING.edgeEdge,
    "elk.spacing.edgeLabel": SPACING.edgeLabel,
    "elk.spacing.edgeNode": SPACING.edgeNode,
    "elk.spacing.nodeNode": SPACING.nodeNode,
  };
}

/**
 * Builds the ELK graph of one view and the lookups its renderers need. A
 * `swimlane` view shows the nodes placed in lanes and their children; a
 * `layered` view shows every node. Relationships to hidden nodes are left out.
 *
 * @param doc - A parsed architecture document.
 * @param viewId - The view to build; the first view by default.
 * @returns The view model.
 */
function buildViewModel(doc: Architecture, viewId?: string): ViewModel {
  const view =
    doc.views.find((candidate) => candidate.id === viewId) ?? doc.views[0];
  if (view === undefined) {
    throw new Error("The architecture has no views");
  }
  const children = new Map<string, ArchNode[]>();
  for (const node of doc.nodes) {
    if (node.parentId !== undefined) {
      children.set(node.parentId, [
        ...(children.get(node.parentId) ?? []),
        node,
      ]);
    }
  }
  const model: ViewModel = {
    cards: new Map(),
    compound: new Set(),
    doc,
    graph: { id: "root" },
    nodes: new Map(doc.nodes.map((node) => [node.id, node])),
    regions: new Map(),
    relationships: new Map(doc.relationships.map((edge) => [edge.id, edge])),
    shown: new Set(),
    view,
  };
  const builder: Builder = { children, doc, model };
  const top =
    view.layout === "swimlane"
      ? swimlaneChildren(builder)
      : layeredChildren(builder);
  const edges = doc.relationships
    .filter(
      (edge) => model.shown.has(edge.source) && model.shown.has(edge.target),
    )
    .map((edge) => edgeElement(edge));
  model.graph = {
    children: top,
    edges,
    id: "root",
    layoutOptions: rootOptions(view),
  };
  return model;
}

/**
 * The category of a node, from its kind.
 *
 * @param node - The node.
 * @returns Its category.
 */
const categoryOf = (node: ArchNode): Category => CATEGORY_OF[node.kind];

export { BOUNDARY_PREFIX, buildViewModel, categoryOf, LANE_PREFIX };
export type { Region, ViewModel };

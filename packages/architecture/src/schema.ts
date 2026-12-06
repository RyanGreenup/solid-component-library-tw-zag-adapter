import { z } from "zod";

/*
 * A declarative description of a system, not of a diagram: what exists, how
 * it is grouped and how it communicates. Colours, icons and coordinates are
 * inferred by the renderer, and `views` choose what each picture shows.
 */

const Id = z
  .string()
  .regex(/^[a-z][a-z0-9_-]*$/u)
  .describe("Lowercase identifier: a letter, then letters, digits, - or _");
const Text = z.string().min(1);
const Texts = z.array(Text).default([]);

const GuaranteeCategory = z.enum([
  "performance",
  "security",
  "reliability",
  "consistency",
  "scalability",
  "operational",
]);

const Guarantee = z.strictObject({
  category: GuaranteeCategory,
  /** Ids of the nodes the guarantee covers. */
  scope: z.array(Id).default([]),
  statement: Text,
});

const System = z.strictObject({
  context: z.strictObject({
    audience: Text.optional(),
    domain: Text,
    scale: Text.optional(),
  }),
  description: Text,
  goals: Texts,
  guarantees: z.array(Guarantee).default([]),
  id: Id,
  name: Text,
  version: Text.optional(),
});

const NodeKind = z.enum([
  "actor",
  "client",
  "gateway",
  "service",
  "component",
  "worker",
  "database",
  "cache",
  "object-store",
  "queue",
  "external-system",
]);

const BoundaryKind = z.enum([
  "system",
  "deployment",
  "network",
  "trust",
  "logical",
]);

const Boundary = z.strictObject({
  description: Text.optional(),
  id: Id,
  kind: BoundaryKind,
  name: Text,
  parentId: Id.optional(),
});

const Node = z.strictObject({
  /** The boundary of a top-level node; a child node is in its parent's. */
  boundaryId: Id.optional(),
  capabilities: Texts,
  constraints: Texts,
  description: Text,
  extensionPoints: Texts,
  id: Id,
  kind: NodeKind,
  name: Text,
  /** The node this one is part of, e.g. the service a component runs in. */
  parentId: Id.optional(),
  responsibilities: Texts,
  technologies: Texts,
});

const RelationshipKind = z.enum([
  "requests",
  "reads",
  "writes",
  "publishes",
  "delivers",
  "replicates",
  "depends-on",
  "observes",
]);

const Relationship = z.strictObject({
  description: Text.optional(),
  id: Id,
  kind: RelationshipKind,
  label: Text.optional(),
  mode: z.enum(["synchronous", "asynchronous"]).optional(),
  payloads: Texts,
  protocol: Text.optional(),
  source: Id,
  target: Id,
});

const DeploymentUnit = z.strictObject({
  nodeIds: z.array(Id).min(1),
  replicas: z.number().int().positive().optional(),
  runtime: Text,
  scaling: Text.optional(),
});

const Deployment = z.strictObject({
  environment: Text.optional(),
  id: Id,
  name: Text,
  observability: Texts,
  platform: Text,
  units: z.array(DeploymentUnit).default([]),
});

const Lane = z.strictObject({
  description: Text.optional(),
  name: Text,
  nodeIds: z.array(Id),
});

const Section = z.enum([
  "context",
  "goals",
  "description",
  "guarantees",
  "legend",
  "deployment",
  "extensions",
]);

const View = z.strictObject({
  deploymentId: Id.optional(),
  /** Nodes described in the side panel, numbered in this order. */
  detailIds: z.array(Id).default([]),
  direction: z.enum(["top-down", "left-right"]).default("top-down"),
  id: Id,
  /** Lanes are the rows of a `swimlane` view, in order. */
  lanes: z.array(Lane).default([]),
  /**
   * `swimlane` draws lanes as rows; a boundary is drawn when its nodes share
   * a lane. `layered` ignores lanes and draws boundaries as containers.
   */
  layout: z.enum(["swimlane", "layered"]).default("swimlane"),
  name: Text,
  sections: z
    .array(Section)
    .default(["context", "goals", "description", "legend"]),
});

const ArchitectureDocument = z.strictObject({
  boundaries: z.array(Boundary).default([]),
  deployments: z.array(Deployment).default([]),
  nodes: z.array(Node).min(1),
  relationships: z.array(Relationship).default([]),
  schemaVersion: z.literal("1.0"),
  system: System,
  views: z.array(View).min(1),
});

type Architecture = z.infer<typeof ArchitectureDocument>;
type ArchitectureInput = z.input<typeof ArchitectureDocument>;
type ArchNode = z.infer<typeof Node>;
type ArchBoundary = z.infer<typeof Boundary>;
type ArchRelationship = z.infer<typeof Relationship>;
type ArchView = z.infer<typeof View>;
type ArchDeployment = z.infer<typeof Deployment>;
type NodeKindName = z.infer<typeof NodeKind>;
type SectionName = z.infer<typeof Section>;

export { ArchitectureDocument, NodeKind };
export type {
  ArchBoundary,
  ArchDeployment,
  Architecture,
  ArchitectureInput,
  ArchNode,
  ArchRelationship,
  ArchView,
  NodeKindName,
  SectionName,
};

import { z } from "zod";

import type { Architecture } from "./schema";

import { ArchitectureDocument } from "./schema";

type Path = (number | string)[];

/** What every check reads: the document, its id sets and the reporter. */
interface Check {
  boundaries: Set<string>;
  deployments: Set<string>;
  doc: Architecture;
  nodes: Set<string>;
  report: (path: Path, message: string) => void;
}

/** A reference to check: the id, where it is, and the ids it may name. */
interface Reference {
  id: string | undefined;
  known: Set<string>;
  path: Path;
}

const duplicates = (ids: readonly string[]): string[] =>
  ids.filter((id, index) => ids.indexOf(id) !== index);

function checkReference(check: Check, reference: Reference): void {
  const { id, known, path } = reference;
  if (id !== undefined && !known.has(id)) {
    check.report(path, `Unknown id: ${id}`);
  }
}

function checkUnique(check: Check): void {
  const { doc } = check;
  const groups = {
    boundaries: doc.boundaries,
    deployments: doc.deployments,
    nodes: doc.nodes,
    relationships: doc.relationships,
    views: doc.views,
  };
  for (const [key, items] of Object.entries(groups)) {
    for (const id of duplicates(items.map((item) => item.id))) {
      check.report([key], `Duplicate id: ${id}`);
    }
  }
}

// Follows `parentId` links and reports each element that reaches itself
function checkAcyclic(check: Check, key: "boundaries" | "nodes"): void {
  const items: readonly { id: string; parentId?: string | undefined }[] =
    check.doc[key];
  const parents = new Map(items.map((item) => [item.id, item.parentId]));
  for (const [index, item] of items.entries()) {
    const seen = new Set<string>();
    let at = item.parentId;
    while (at !== undefined && at !== item.id && !seen.has(at)) {
      seen.add(at);
      at = parents.get(at);
    }
    if (at === item.id) {
      check.report(
        [key, index, "parentId"],
        `Containment cycle through ${item.id}`,
      );
    }
  }
}

function checkStructure(check: Check): void {
  for (const [at, boundary] of check.doc.boundaries.entries()) {
    const path = ["boundaries", at, "parentId"];
    checkReference(check, {
      id: boundary.parentId,
      known: check.boundaries,
      path,
    });
  }
  for (const [at, node] of check.doc.nodes.entries()) {
    const path = ["nodes", at];
    checkReference(check, {
      id: node.parentId,
      known: check.nodes,
      path: [...path, "parentId"],
    });
    checkReference(check, {
      id: node.boundaryId,
      known: check.boundaries,
      path: [...path, "boundaryId"],
    });
    if (node.parentId !== undefined && node.boundaryId !== undefined) {
      check.report(
        [...path, "boundaryId"],
        "A child node is in its parent's boundary",
      );
    }
  }
  checkAcyclic(check, "boundaries");
  checkAcyclic(check, "nodes");
}

function checkReferences(check: Check): void {
  const { doc, nodes: known } = check;
  for (const [at, edge] of doc.relationships.entries()) {
    checkReference(check, {
      id: edge.source,
      known,
      path: ["relationships", at, "source"],
    });
    checkReference(check, {
      id: edge.target,
      known,
      path: ["relationships", at, "target"],
    });
  }
  for (const [at, guarantee] of doc.system.guarantees.entries()) {
    for (const [k, id] of guarantee.scope.entries()) {
      checkReference(check, {
        id,
        known,
        path: ["system", "guarantees", at, "scope", k],
      });
    }
  }
  for (const [at, deployment] of doc.deployments.entries()) {
    for (const [u, unit] of deployment.units.entries()) {
      for (const [k, id] of unit.nodeIds.entries()) {
        checkReference(check, {
          id,
          known,
          path: ["deployments", at, "units", u, "nodeIds", k],
        });
      }
    }
  }
}

function checkLanes(check: Check, viewIndex: number): void {
  const children = new Set(
    check.doc.nodes.flatMap((node) =>
      node.parentId === undefined ? [] : [node.id],
    ),
  );
  const placed = new Set<string>();
  for (const [j, lane] of (check.doc.views[viewIndex]?.lanes ?? []).entries()) {
    for (const [k, id] of lane.nodeIds.entries()) {
      const path = ["views", viewIndex, "lanes", j, "nodeIds", k];
      checkReference(check, { id, known: check.nodes, path });
      if (placed.has(id)) {
        check.report(path, `Node already placed: ${id}`);
      }
      if (children.has(id)) {
        check.report(path, `A child node is placed with its parent: ${id}`);
      }
      placed.add(id);
    }
  }
}

function checkViews(check: Check): void {
  for (const [at, view] of check.doc.views.entries()) {
    if (view.layout === "swimlane" && view.lanes.length === 0) {
      check.report(
        ["views", at, "lanes"],
        "A swimlane view needs at least one lane",
      );
    }
    checkLanes(check, at);
    for (const [k, id] of view.detailIds.entries()) {
      checkReference(check, {
        id,
        known: check.nodes,
        path: ["views", at, "detailIds", k],
      });
    }
    const path = ["views", at, "deploymentId"];
    checkReference(check, {
      id: view.deploymentId,
      known: check.deployments,
      path,
    });
  }
}

/**
 * The architecture schema with its cross-reference checks: unique ids, known
 * references, no containment cycles, and each node placed in one lane at most.
 * JSON Schema cannot express these, so they run here.
 */
const ArchitectureSchema = ArchitectureDocument.superRefine((doc, ctx) => {
  const check: Check = {
    boundaries: new Set(doc.boundaries.map((boundary) => boundary.id)),
    deployments: new Set(doc.deployments.map((deployment) => deployment.id)),
    doc,
    nodes: new Set(doc.nodes.map((node) => node.id)),
    report: (path, message) => {
      ctx.addIssue({ code: "custom", message, path });
    },
  };
  checkUnique(check);
  checkStructure(check);
  checkReferences(check);
  checkViews(check);
});

/**
 * Parses and checks an architecture document.
 *
 * @param input - The document, e.g. parsed from YAML or JSON.
 * @returns Zod's result: the document with defaults applied, or every issue.
 */
function parseArchitecture(input: unknown): z.ZodSafeParseResult<Architecture> {
  return ArchitectureSchema.safeParse(input);
}

/**
 * The JSON Schema of an architecture document's input, for editor
 * completion and structured model output. It cannot hold the cross-reference
 * checks; run `parseArchitecture` as well.
 *
 * @returns A draft 2020-12 JSON Schema.
 */
function architectureJsonSchema(): z.core.JSONSchema.JSONSchema {
  return z.toJSONSchema(ArchitectureDocument, {
    io: "input",
    reused: "ref",
    target: "draft-2020-12",
  });
}

export { architectureJsonSchema, ArchitectureSchema, parseArchitecture };

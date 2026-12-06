import type { ArchitectureInput } from "../src";

import { relate } from "./relate";

const ASYNC = { mode: "asynchronous" } as const;

/** A document search service, drawn with nested boundaries and no lanes. */
const docsPlatform = {
  boundaries: [
    {
      id: "sources",
      kind: "logical",
      name: "Background sync sources — capped set",
    },
    {
      id: "pod",
      kind: "deployment",
      name: "Docs Platform v3 — single Go service per Kubernetes pod",
    },
    {
      id: "sync-plane",
      kind: "logical",
      name: "Supervised background sync — isolated write plane",
      parentId: "pod",
    },
    {
      id: "local-state",
      kind: "logical",
      name: "Task-local state & snapshots",
      parentId: "pod",
    },
  ],
  nodes: [
    {
      description: "Browser and API callers",
      id: "client",
      kind: "client",
      name: "Client",
    },
    {
      description: "/api/search, /api/docs, /api/suggest, /api/admin",
      id: "edge",
      kind: "gateway",
      name: "Shared Edge Gateway",
    },
    {
      description: "Session hints & warm caches",
      id: "redis",
      kind: "cache",
      name: "Redis",
    },
    {
      description: "Feature flags & tenant config",
      id: "params",
      kind: "external-system",
      name: "Parameter Store",
    },
    {
      boundaryId: "sources",
      description: "Document metadata, ACLs & tenant policy",
      id: "postgres",
      kind: "database",
      name: "Postgres",
    },
    {
      boundaryId: "sources",
      description: "PDFs, HTML, images & extracted text",
      id: "blobs",
      kind: "object-store",
      name: "Object Storage",
    },
    {
      boundaryId: "sources",
      description: "Embeddings, rerankers & OCR models",
      id: "registry",
      kind: "external-system",
      name: "Model Registry",
    },
    {
      boundaryId: "pod",
      description: "Routes /api/search/* in process",
      id: "router",
      kind: "gateway",
      name: "HTTP Router",
    },
    {
      boundaryId: "pod",
      constraints: ["Separate bounded CPU pool", "Deadlines"],
      description:
        "Typed Go handlers and ranking on a separate bounded CPU pool with deadlines.",
      id: "search",
      kind: "service",
      name: "Search Core",
    },
    {
      boundaryId: "pod",
      description: "No experiments; isolated from CPU pools",
      id: "suggestions",
      kind: "component",
      name: "Suggestions",
    },
    {
      boundaryId: "pod",
      description: "Dedicated bounded worker pool",
      id: "enrichment",
      kind: "worker",
      name: "OCR & Enrichment",
    },
    {
      boundaryId: "pod",
      description: "SQLite doc, ACL and index stores",
      id: "serving-state",
      kind: "component",
      name: "ServingState",
    },
    {
      boundaryId: "pod",
      description: "Shared search & suggest, default-tenant fallback",
      id: "tenants",
      kind: "component",
      name: "Tenant Selection",
    },
    {
      boundaryId: "pod",
      description: "Bounded blocking workers",
      id: "sqlite-pool",
      kind: "database",
      name: "Read-Only SQLite Pool",
    },
    {
      boundaryId: "sync-plane",
      description: "Backfill / refresh across document subtypes",
      id: "poller",
      kind: "worker",
      name: "Postgres Poller",
    },
    {
      boundaryId: "sync-plane",
      description: "Fetch files, parse, OCR, normalise",
      id: "blob-sync",
      kind: "worker",
      name: "Blob & Extraction Sync",
    },
    {
      boundaryId: "sync-plane",
      description: "Atomic file swap and immutable snapshot refresh",
      id: "model-sync",
      kind: "worker",
      name: "Model & Snapshot Sync",
    },
    {
      boundaryId: "sync-plane",
      constraints: ["Single bounded thread"],
      description: "Single bounded thread with a transaction queue",
      id: "writer",
      kind: "worker",
      name: "Dedicated SQLite Writer",
    },
    {
      boundaryId: "local-state",
      description: "docs_x, acl_x, idx_x, sync_x tables",
      id: "local-sqlite",
      kind: "database",
      name: "Task Local SQLites (WAL)",
    },
    {
      boundaryId: "local-state",
      description: "Embeddings, OCR, reranker and metadata files",
      id: "local-models",
      kind: "object-store",
      name: "Local Models & Snapshots",
    },
    {
      boundaryId: "local-state",
      description: "Checks local freshness & state",
      id: "readyz",
      kind: "component",
      name: "/readyz",
    },
  ],
  relationships: [
    relate("client", "edge", { kind: "requests", protocol: "HTTPS" }),
    relate("edge", "router", {
      kind: "requests",
      label: "serving-time API version",
    }),
    relate("router", "search", { kind: "requests", label: "route" }),
    relate("router", "suggestions", { kind: "requests", label: "suggest…" }),
    relate("router", "enrichment", { kind: "requests", label: "enrich…" }),
    relate("redis", "suggestions", {
      kind: "delivers",
      label: "cohort / session hints",
    }),
    relate("params", "router", {
      kind: "delivers",
      label: "TTL cache + env refresh",
    }),
    relate("search", "serving-state", { kind: "reads" }),
    relate("search", "tenants", { kind: "reads" }),
    relate("search", "enrichment", {
      kind: "requests",
      label: "personalisation / ACL checks",
    }),
    relate("suggestions", "serving-state", { kind: "reads" }),
    relate("enrichment", "tenants", { kind: "reads" }),
    relate("serving-state", "sqlite-pool", { kind: "reads" }),
    relate("sqlite-pool", "local-sqlite", {
      kind: "reads",
      label: "read-only WAL snapshots",
    }),
    relate("tenants", "readyz", {
      kind: "observes",
      label: "check & file freshness",
    }),
    relate("postgres", "poller", {
      kind: "delivers",
      label: "document version",
      ...ASYNC,
    }),
    relate("blobs", "blob-sync", {
      kind: "delivers",
      label: "snapshot inputs",
      ...ASYNC,
    }),
    relate("registry", "model-sync", {
      kind: "delivers",
      label: "model version",
      ...ASYNC,
    }),
    relate("poller", "writer", {
      kind: "writes",
      label: "formatted rows",
      ...ASYNC,
    }),
    relate("blob-sync", "writer", {
      kind: "writes",
      label: "parsed content",
      ...ASYNC,
    }),
    relate("model-sync", "writer", {
      kind: "writes",
      label: "model artifacts",
      ...ASYNC,
    }),
    relate("writer", "local-sqlite", {
      kind: "writes",
      label: "cohort / ACL / feature tables",
      ...ASYNC,
    }),
    relate("model-sync", "local-models", {
      kind: "writes",
      label: "model & snapshot metadata",
      ...ASYNC,
    }),
    relate("local-sqlite", "readyz", { kind: "observes" }),
    relate("local-models", "readyz", { kind: "observes" }),
  ],
  schemaVersion: "1.0",
  system: {
    context: { domain: "Document search", scale: "Multi-tenant" },
    description:
      "Consolidates the serving plane into one Go binary with strict bulkheads: in-process tenant routing, separate bounded worker pools for search and enrichment, immutable snapshot swaps, a dedicated /readyz probe, and a single supervised sync worker writing to task-local SQLite WAL.",
    goals: ["One Go runtime", "No internal HTTP", "Read-only request path"],
    guarantees: [
      {
        category: "reliability",
        statement: "Search and enrichment run in separate bounded pools",
        scope: ["search", "enrichment"],
      },
      {
        category: "consistency",
        statement: "Snapshots swap atomically and are immutable once served",
        scope: ["model-sync", "local-models"],
      },
      {
        category: "consistency",
        statement: "One writer thread owns all SQLite writes",
        scope: ["writer"],
      },
    ],
    id: "docs-platform",
    name: "Docs Platform",
    version: "3",
  },
  views: [
    {
      detailIds: ["router", "search", "enrichment", "writer"],
      id: "serving",
      layout: "layered",
      name: "Serving and sync planes",
      sections: ["description", "guarantees", "legend"],
    },
  ],
} satisfies ArchitectureInput;

export { docsPlatform };

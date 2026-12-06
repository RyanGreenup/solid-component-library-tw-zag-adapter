import type { ArchitectureInput } from "../src";

import { relate } from "./relate";

const ASYNC = { mode: "asynchronous" } as const;
const SYNC = { mode: "synchronous" } as const;

/** A recommendation platform, drawn in swimlanes: one lane per layer. */
const atlas = {
  deployments: [
    {
      environment: "dev · staging · prod",
      id: "aws",
      name: "AWS",
      observability: ["CloudWatch", "OpenTelemetry"],
      platform: "AWS (ECS / Fargate)",
      units: [
        {
          nodeIds: ["recommendations"],
          runtime: "ECS service",
          scaling: "autoscaling, 4–8 tasks",
        },
        { nodeIds: ["refresh"], runtime: "ECS scheduled tasks", replicas: 1 },
        {
          nodeIds: ["postgres", "redis", "objects"],
          runtime: "Managed data",
          scaling: "Aurora, ElastiCache, S3",
        },
      ],
    },
  ],
  nodes: [
    {
      description: "Server-rendered single-page app",
      id: "web",
      kind: "client",
      name: "Web App",
      technologies: ["SSR / SPA"],
    },
    {
      description: "Native shopping apps",
      id: "mobile",
      kind: "client",
      name: "Mobile App",
      technologies: ["iOS", "Android"],
    },
    {
      description: "Server-to-server integrations",
      id: "partner",
      kind: "client",
      name: "Partner API",
    },
    {
      description: "Operations tooling",
      extensionPoints: ["Add clients: CLI, batch, webhook"],
      id: "admin",
      kind: "client",
      name: "Admin Console",
    },
    {
      description:
        "Single entry point that routes, authenticates and shapes requests.",
      id: "gateway",
      kind: "gateway",
      name: "API Gateway / Edge Router",
      responsibilities: [
        "Routing",
        "Auth (OIDC)",
        "Rate limiting",
        "Request shaping",
      ],
    },
    {
      constraints: ["Single binary", "Read-only requests", "High concurrency"],
      description:
        "Serves read-only recommendation requests from one Axum binary.",
      extensionPoints: ["Replace Axum with another runtime (Hono, Nest)"],
      id: "recommendations",
      kind: "service",
      name: "Recommendation Service",
      responsibilities: [
        "Trending",
        "Experimentation",
        "Personalisation",
        "KGAT on an isolated CPU pool",
      ],
      technologies: ["Axum"],
    },
    {
      description: "Pre-computed, fast lookup",
      id: "trending",
      kind: "component",
      name: "Trending",
      parentId: "recommendations",
    },
    {
      description: "A/B and cohort selection",
      id: "experiments",
      kind: "component",
      name: "Experiments",
      parentId: "recommendations",
    },
    {
      description: "Personalisation, ranking and blending",
      id: "ranking",
      kind: "component",
      name: "Recommendations",
      parentId: "recommendations",
    },
    {
      description: "Isolated CPU pool for graph embeddings",
      id: "kgat",
      kind: "component",
      name: "KGAT Pool",
      parentId: "recommendations",
    },
    {
      description: "Transactional data: users, config, experiments",
      extensionPoints: ["Swap data stores: RDS, CloudNativePG"],
      id: "postgres",
      kind: "database",
      name: "PostgreSQL",
    },
    {
      description: "Cache, cohorts and feature flags",
      id: "redis",
      kind: "cache",
      name: "Redis",
    },
    {
      description: "Models, embeddings, snapshots and artifacts",
      extensionPoints: ["Swap object stores: MinIO, Garage"],
      id: "objects",
      kind: "object-store",
      name: "Object Storage",
      technologies: ["S3"],
    },
    {
      constraints: [
        "Supervised workers",
        "Isolated write plane",
        "Idempotent tasks",
      ],
      description:
        "Supervised workers that ingest, train and publish models and snapshots to the data layer.",
      extensionPoints: ["Add background jobs: training, enrichment, exports"],
      id: "refresh",
      kind: "worker",
      name: "Refresh & Sync Pipeline",
    },
    {
      description: "External sources: aurora, feeds",
      id: "ingest",
      kind: "worker",
      name: "Ingest",
      parentId: "refresh",
    },
    {
      description: "Transforms and feature tables",
      id: "process",
      kind: "worker",
      name: "Process",
      parentId: "refresh",
    },
    {
      description: "Models and embeddings",
      id: "train",
      kind: "worker",
      name: "Train / Build",
      parentId: "refresh",
    },
    {
      description: "Snapshots and versioned artifacts",
      id: "publish",
      kind: "worker",
      name: "Publish",
      parentId: "refresh",
    },
    {
      description: "First- and third-party data",
      id: "feeds",
      kind: "external-system",
      name: "Data Feeds",
    },
    {
      description: "Model versions and metadata",
      id: "registry",
      kind: "external-system",
      name: "Model Registry",
    },
    {
      description: "Metrics, logs and traces",
      id: "monitoring",
      kind: "external-system",
      name: "Monitoring & Alerts",
    },
    {
      description: "Single sign-on and OIDC",
      id: "idp",
      kind: "external-system",
      name: "Identity Provider",
    },
  ],
  relationships: [
    relate("web", "gateway", {
      kind: "requests",
      label: "HTTPS (TLS)",
      protocol: "HTTPS",
      ...SYNC,
    }),
    relate("mobile", "gateway", {
      kind: "requests",
      protocol: "HTTPS",
      ...SYNC,
    }),
    relate("partner", "gateway", {
      kind: "requests",
      protocol: "HTTPS",
      ...SYNC,
    }),
    relate("admin", "gateway", {
      kind: "requests",
      protocol: "HTTPS",
      ...SYNC,
    }),
    relate("gateway", "recommendations", { kind: "requests", ...SYNC }),
    relate("trending", "redis", { kind: "reads" }),
    relate("experiments", "postgres", { kind: "reads" }),
    relate("ranking", "redis", { kind: "reads" }),
    relate("kgat", "objects", { kind: "reads" }),
    relate("ingest", "process", { kind: "delivers", ...ASYNC }),
    relate("process", "train", { kind: "delivers", ...ASYNC }),
    relate("train", "publish", { kind: "delivers", ...ASYNC }),
    relate("publish", "redis", { kind: "writes", ...ASYNC }),
    relate("publish", "objects", { kind: "writes", ...ASYNC }),
    relate("ingest", "feeds", { kind: "reads", label: "pull", ...ASYNC }),
    relate("train", "registry", {
      kind: "publishes",
      label: "model versions",
      ...ASYNC,
    }),
  ],
  schemaVersion: "1.0",
  system: {
    context: {
      audience: "Product and platform teams",
      domain: "Content personalisation",
      scale: "Medium–high (multi-tenant)",
    },
    description:
      "Real-time, experiment-driven recommendations from a single scalable service, with separated compute pools and a supervised background refresh pipeline.",
    goals: [
      "Real-time recommendations",
      "Safe experimentation",
      "High throughput & isolation",
      "Fresh, consistent data",
      "Cost efficient & scalable",
    ],
    guarantees: [
      {
        category: "operational",
        statement: "Single, cohesive service (Axum)",
        scope: ["recommendations"],
      },
      {
        category: "performance",
        statement: "Separated compute pools (e.g. KGAT)",
        scope: ["kgat"],
      },
      {
        category: "reliability",
        statement: "Supervised, isolated write plane",
        scope: ["refresh"],
      },
      {
        category: "consistency",
        statement: "Versioned models & snapshots",
        scope: ["publish", "objects"],
      },
      {
        category: "scalability",
        statement: "High-throughput, read-optimised request path",
        scope: ["recommendations"],
      },
    ],
    id: "atlas",
    name: "Atlas",
    version: "3.0",
  },
  views: [
    {
      deploymentId: "aws",
      detailIds: ["gateway", "recommendations", "refresh", "redis"],
      id: "overview",
      lanes: [
        {
          description: "Consumers of the system",
          name: "Clients",
          nodeIds: ["web", "mobile", "partner", "admin"],
        },
        {
          description: "Traffic control, security and request routing",
          name: "Edge / Entry",
          nodeIds: ["gateway"],
        },
        {
          description: "Domain logic and request processing",
          name: "Core Services",
          nodeIds: ["recommendations"],
        },
        {
          description: "Persistent and runtime state",
          name: "Data / State",
          nodeIds: ["postgres", "redis", "objects"],
        },
        {
          description: "Asynchronous and scheduled work",
          name: "Background Processing",
          nodeIds: ["refresh"],
        },
        {
          description: "Data sources and third-party systems",
          name: "External Integrations",
          nodeIds: ["feeds", "registry", "monitoring", "idp"],
        },
      ],
      layout: "swimlane",
      name: "Recommendation & Experimentation Platform",
      sections: [
        "context",
        "goals",
        "description",
        "guarantees",
        "legend",
        "deployment",
        "extensions",
      ],
    },
    {
      detailIds: ["recommendations", "refresh"],
      direction: "left-right",
      id: "data-flow",
      layout: "layered",
      name: "Data flow",
      sections: ["description", "legend"],
    },
  ],
} satisfies ArchitectureInput;

export { atlas };

import type { NodeKindName } from "./schema";

import { MIX } from "./constants";

/** The functional layers that node kinds belong to; they set the colours. */
type Category =
  | "background"
  | "clients"
  | "core"
  | "data"
  | "external"
  | "ingress";

interface CategoryStyle {
  /** A CSS colour; override it with the `--arch-<category>` property. */
  accent: string;
  description: string;
  label: string;
}

const CATEGORY_OF: Record<NodeKindName, Category> = {
  actor: "clients",
  cache: "data",
  client: "clients",
  component: "core",
  database: "data",
  "external-system": "external",
  gateway: "ingress",
  "object-store": "data",
  queue: "background",
  service: "core",
  worker: "background",
};

/** In the order a legend lists them. */
const CATEGORIES: Record<Category, CategoryStyle> = {
  clients: {
    accent: "var(--arch-clients, #64748b)",
    description: "Consumers and initiating actors",
    label: "Clients & actors",
  },
  ingress: {
    accent: "var(--arch-ingress, #3b82f6)",
    description: "Gateways, proxies and entry points",
    label: "Ingress & routing",
  },
  core: {
    accent: "var(--arch-core, #8b5cf6)",
    description: "Domain logic and request processing",
    label: "Core services",
  },
  data: {
    accent: "var(--arch-data, #22c55e)",
    description: "Persistent and transient storage",
    label: "Data & state",
  },
  background: {
    accent: "var(--arch-background, #f59e0b)",
    description: "Workers and asynchronous execution",
    label: "Background processing",
  },
  external: {
    accent: "var(--arch-external, #78716c)",
    description: "Third-party systems and dependencies",
    label: "External integrations",
  },
};

const CATEGORY_ORDER: readonly Category[] = [
  "clients",
  "ingress",
  "core",
  "data",
  "background",
  "external",
];

const mix = (colour: string, percent: number, base: string): string =>
  `color-mix(in oklab, ${colour} ${String(percent)}%, ${base})`;

/** The colours a category paints with, mixed over the design-system tokens. */
function categoryPaint(category: Category): {
  fill: string;
  labelFill: string;
  laneFill: string;
  stroke: string;
  text: string;
} {
  const { accent } = CATEGORIES[category];
  const card = "var(--card, #fff)";
  return {
    fill: mix(accent, MIX.cardFill, card),
    labelFill: mix(accent, MIX.labelFill, card),
    laneFill: mix(accent, MIX.laneFill, card),
    stroke: mix(accent, MIX.stroke, card),
    text: mix(accent, MIX.text, "var(--card-foreground, #111)"),
  };
}

/**
 * The category most of the given kinds belong to; ties go to the earlier
 * category in legend order.
 *
 * @param kinds - The kinds of a set of nodes.
 * @returns The dominant category, or `undefined` for no kinds.
 */
function dominantCategory(
  kinds: readonly NodeKindName[],
): Category | undefined {
  const counts = new Map<Category, number>();
  for (const kind of kinds) {
    const category = CATEGORY_OF[kind];
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  // A stable sort keeps legend order between equal counts
  return CATEGORY_ORDER.filter((category) => counts.has(category)).toSorted(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0),
  )[0];
}

export {
  CATEGORIES,
  CATEGORY_OF,
  CATEGORY_ORDER,
  categoryPaint,
  dominantCategory,
};
export type { Category, CategoryStyle };

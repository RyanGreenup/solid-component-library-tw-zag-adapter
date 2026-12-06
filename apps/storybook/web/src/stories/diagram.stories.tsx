/**
 * The diagram of `@ryangreenup/diagram`: a graph laid out by ELK and drawn as
 * SVG. It takes its colours from the design-system tokens that
 * `src/index.css` loads.
 */
import type {
  ElkLayouter,
  ElkNode,
  NodeMeta,
  NodeRenderProps,
} from "@ryangreenup/diagram";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Diagram, runLayout } from "@ryangreenup/diagram";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

const LAYERED = { "elk.algorithm": "layered", "elk.direction": "RIGHT" };

const node = (id: string, height = 30): ElkNode => ({
  height,
  id,
  labels: [{ text: id }],
  width: 150,
});

const edge = (
  source: string,
  target: string,
): { id: string; sources: string[]; targets: string[] } => ({
  id: `${source}-${target}`,
  sources: [source],
  targets: [target],
});

const STAGES = ["ingest", "parse", "enrich", "store"];

const PIPELINE: ElkNode = {
  children: STAGES.map((id) => node(id)),
  edges: [
    edge("ingest", "parse"),
    edge("ingest", "enrich"),
    edge("parse", "store"),
    edge("enrich", "store"),
  ],
  id: "root",
  layoutOptions: LAYERED,
};

const GROUP_OPTIONS = {
  "elk.padding": "[top=40,left=16,bottom=16,right=16]",
};

const SERVICES: ElkNode = {
  children: [
    node("browser"),
    {
      children: [node("gateway"), node("auth"), node("orders")],
      edges: [edge("gateway", "auth"), edge("gateway", "orders")],
      id: "backend",
      labels: [{ text: "BACKEND" }],
      layoutOptions: GROUP_OPTIONS,
    },
    {
      children: [node("postgres"), node("redis")],
      id: "data",
      labels: [{ text: "DATA" }],
      layoutOptions: GROUP_OPTIONS,
    },
  ],
  edges: [
    edge("browser", "gateway"),
    edge("orders", "postgres"),
    edge("auth", "redis"),
  ],
  id: "root",
  layoutOptions: { ...LAYERED, "elk.hierarchyHandling": "INCLUDE_CHILDREN" },
};

const BANDS = [
  { label: "Sources", nodeIds: ["ingest"] },
  { label: "Transform", nodeIds: ["parse", "enrich"] },
];

const BANDED: ElkNode = {
  ...PIPELINE,
  layoutOptions: {
    ...LAYERED,
    "elk.layered.spacing.nodeNodeBetweenLayers": "80",
    "elk.padding": "[top=56,left=28,bottom=28,right=28]",
    "elk.spacing.nodeNode": "48",
  },
};

const TALL = 60;

const DETAILED: ElkNode = {
  ...PIPELINE,
  children: STAGES.map((id) => node(id, TALL)),
};

const DETAILS: Record<string, NodeMeta> = {
  enrich: { dashed: true, group: "compute", lines: ["lambda", "enrich"] },
  ingest: {
    badge: "×2",
    group: "queue",
    lines: ["queue", "ingest"],
    sub: "events.fifo",
  },
  parse: { group: "compute", lines: ["lambda", "parse"], tag: "update" },
  store: {
    group: "storage",
    lines: ["bucket", "store"],
    sub: "s3://events",
    tag: "create",
  },
};

const TAG_COLORS: Record<string, string> = {
  create: "#1b8a3a",
  update: "#d98200",
};

const Frame = (props: { children: JSX.Element }): JSX.Element => (
  <div class="w-full max-w-4xl bg-background p-4 text-foreground">
    {props.children}
  </div>
);

/** A node drawn as a pill, in the node's own coordinates. */
const PillNode = (props: NodeRenderProps): JSX.Element => (
  <>
    <rect
      width={props.node.width}
      height={props.node.height}
      rx="22"
      fill="var(--primary)"
    />
    <text
      x={(props.node.width ?? 0) / 2}
      y={(props.node.height ?? 0) / 2}
      text-anchor="middle"
      dominant-baseline="middle"
      font-size="12"
      fill="var(--primary-foreground)"
    >
      {props.node.id}
    </text>
  </>
);

/**
 * Renaming a node changes `meta`, which redraws that node only. Adding a
 * node changes `graph`, which runs the layout again and moves the others.
 */
const ReactiveDiagram = (): JSX.Element => {
  const [graph, setGraph] = createSignal(PIPELINE);
  const [meta, setMeta] = createSignal<Record<string, NodeMeta>>({});
  const [layouts, setLayouts] = createSignal(0);
  const countingElk: ElkLayouter = {
    layout: async (input, args) => {
      const laidOut = await runLayout(input, args?.layoutOptions);
      setLayouts((count) => count + 1);
      return laidOut;
    },
  };
  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-3">
        <Button
          onClick={() => {
            setMeta({ parse: { lines: ["renamed"] } });
          }}
        >
          Rename parse
        </Button>
        <Button
          onClick={() => {
            setGraph({
              ...PIPELINE,
              children: [...(PIPELINE.children ?? []), node("audit")],
              edges: [...(PIPELINE.edges ?? []), edge("store", "audit")],
            });
          }}
        >
          Add node
        </Button>
        <output class="text-sm text-muted-foreground">
          Layouts: {layouts()}
        </output>
      </div>
      <Diagram graph={graph()} elk={countingElk} meta={meta()} />
    </div>
  );
};

const meta = {
  title: "Diagrams/Diagram",
  parameters: { layout: "padded" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Frame>
      <Diagram graph={PIPELINE} fallback={<p>Laying out…</p>} />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await waitFor(async () => {
      await expect(
        canvasElement.querySelectorAll("[data-node-id]"),
      ).toHaveLength(STAGES.length);
    });
  },
};

/** A node with children is drawn as a labelled group behind them. */
export const Grouped: Story = {
  render: () => (
    <Frame>
      <Diagram graph={SERVICES} />
    </Frame>
  ),
};

/** Bands label sets of top-level nodes without changing the layout. */
export const Bands: Story = {
  render: () => (
    <Frame>
      <Diagram graph={BANDED} bands={BANDS} />
    </Frame>
  ),
};

/** `meta` adds text lines, an accent per group, and tag and badge pills. */
export const NodeDetails: Story = {
  render: () => (
    <Frame>
      <Diagram
        graph={DETAILED}
        meta={DETAILS}
        tagColorFor={(tag) => TAG_COLORS[tag]}
      />
    </Frame>
  ),
};

export const CustomNode: Story = {
  render: () => (
    <Frame>
      <Diagram graph={PIPELINE} renderNode={PillNode} />
    </Frame>
  ),
};

export const Reactive: Story = {
  render: () => (
    <Frame>
      <ReactiveDiagram />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText("Layouts: 1");
    const parse = canvasElement.querySelector('[data-node-id="parse"]');

    await userEvent.click(canvas.getByText("Rename parse"));
    await waitFor(async () => {
      await expect(parse?.textContent).toBe("renamed");
    });
    await expect(canvas.getByText("Layouts: 1")).toBeVisible();

    await userEvent.click(canvas.getByText("Add node"));
    await canvas.findByText("Layouts: 2");
    await expect(canvasElement.querySelector('[data-node-id="parse"]')).toBe(
      parse,
    );
  },
};

export default meta;

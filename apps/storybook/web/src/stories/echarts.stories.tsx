/**
 * The charts of `@ryangreenup/echarts`, one story each. They take their
 * colours from the design-system tokens that `src/index.css` loads.
 */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  AreaChart,
  BarChart,
  Chart,
  DonutChart,
  EchartThemeProvider,
  FlameChart,
  FlameGraphDataContainer,
  LineChart,
  SparkAreaChart,
  SparkBarChart,
  SparkLineChart,
  useTokenTheme,
} from "@ryangreenup/echarts";
import { Show } from "solid-js";
import { expect, waitFor } from "storybook/test";

import { CPU_PROFILE } from "./flamechart/data";

const MONTHLY = [
  { margin: 18, month: "Jan", returns: 12, sales: 120 },
  { margin: 22, month: "Feb", returns: 18, sales: 180 },
  { margin: 19, month: "Mar", returns: 15, sales: 150 },
  { margin: 27, month: "Apr", returns: 21, sales: 240 },
  { margin: 24, month: "May", returns: 17, sales: 210 },
  { margin: 31, month: "Jun", returns: 25, sales: 290 },
];

const TIDY = MONTHLY.flatMap((row) => [
  { amount: row.sales, metric: "Sales", month: row.month },
  { amount: row.returns, metric: "Returns", month: row.month },
]);

const CHANNELS = [
  { channel: "Organic", visits: 420 },
  { channel: "Referral", visits: 180 },
  { channel: "Social", visits: 140 },
  { channel: "Email", visits: 90 },
];

const BRAND_PALETTE = ["#0ea5e9", "#f97316", "#10b981"];

const formatDollars = (value: number): string => `$${String(value)}`;

/** Charts fill their parent's width and need it to have a height. */
const Frame = (props: { children: JSX.Element }): JSX.Element => (
  <div class="h-80 w-full max-w-2xl bg-background p-4 text-foreground">
    {props.children}
  </div>
);

const SparkCell = (props: {
  children: JSX.Element;
  label: string;
}): JSX.Element => (
  <div class="flex items-center gap-3 text-sm">
    <span class="w-12 text-muted-foreground">{props.label}</span>
    <div class="h-10 w-32">{props.children}</div>
  </div>
);

const BrandThemed = (): JSX.Element => {
  const tokens = useTokenTheme();
  return (
    <EchartThemeProvider
      theme={() => ({ ...tokens(), palette: BRAND_PALETTE })}
    >
      <LineChart data={MONTHLY} x="month" y={["sales", "returns", "margin"]} />
    </EchartThemeProvider>
  );
};

const meta = {
  title: "Charts/ECharts",
  parameters: { layout: "padded" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** Wide data: one series per measure field. */
export const Bar: Story = {
  render: () => (
    <Frame>
      <BarChart
        data={MONTHLY}
        valueFormatter={formatDollars}
        x="month"
        y={["sales", "returns"]}
      />
    </Frame>
  ),
  // The chart draws on a canvas, so the check is that one was laid out.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await waitFor(async () => {
      const canvas = canvasElement.querySelector("canvas");

      await expect(canvas?.width).toBeGreaterThan(0);
    });
  },
};

/** Tidy data: the `color` field splits the rows into series. */
export const BarStacked: Story = {
  render: () => (
    <Frame>
      <BarChart color="metric" data={TIDY} stack x="month" y="amount" />
    </Frame>
  ),
};

export const Line: Story = {
  render: () => (
    <Frame>
      <LineChart data={MONTHLY} x="month" y={["sales", "returns"]} />
    </Frame>
  ),
};

export const Area: Story = {
  render: () => (
    <Frame>
      <AreaChart data={MONTHLY} x="month" y={["sales", "returns"]} />
    </Frame>
  ),
};

/** Bar and line layers share the x axis; the line uses the right axis. */
export const Combo: Story = {
  render: () => (
    <Frame>
      <Chart
        data={MONTHLY}
        layers={[
          { type: "bar", y: "sales" },
          { axis: "right", type: "line", y: "margin" },
        ]}
        type="combo"
        x="month"
      />
    </Frame>
  ),
};

export const Donut: Story = {
  render: () => (
    <Frame>
      <DonutChart color="channel" data={CHANNELS} size="visits" />
    </Frame>
  ),
};

export const Pie: Story = {
  render: () => (
    <Frame>
      <DonutChart color="channel" data={CHANNELS} size="visits" variant="pie" />
    </Frame>
  ),
};

export const Sparklines: Story = {
  render: () => (
    <div class="flex flex-col gap-4 bg-background p-4 text-foreground">
      <SparkCell label="Area">
        <SparkAreaChart data={MONTHLY} x="month" y="sales" />
      </SparkCell>
      <SparkCell label="Line">
        <SparkLineChart data={MONTHLY} x="month" y="sales" />
      </SparkCell>
      <SparkCell label="Bar">
        <SparkBarChart data={MONTHLY} x="month" y="sales" />
      </SparkCell>
    </div>
  ),
};

/** A provider overrides the palette that the design-system tokens supply. */
export const CustomPalette: Story = {
  render: () => (
    <Frame>
      <BrandThemed />
    </Frame>
  ),
};

const FLAME_DATA = new FlameGraphDataContainer(CPU_PROFILE);

/**
 * The bare flame chart: one tree on a canvas, as tall as the tree is deep.
 * `Components/Flamechart` composes it with a table, a search and a menu.
 *
 * @returns The chart, or nothing for an empty profile.
 */
const Flame = (): JSX.Element => (
  <div class="w-full bg-background p-4 text-foreground">
    <Show when={FLAME_DATA.getRoot()}>
      {(root) => (
        <FlameChart
          data={FLAME_DATA}
          root={root()}
          totalViewTicks={root().value}
        />
      )}
    </Show>
  </div>
);

/** A CPU profile as a flame graph, colored by package. */
export const FlameGraph: Story = {
  render: () => <Flame />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await waitFor(async () => {
      const canvas = canvasElement.querySelector("canvas");
      await expect(canvas?.width ?? 0).toBeGreaterThan(0);
    });
  },
};

export default meta;

import { cleanup, render } from "@solidjs/testing-library";
import { createSignal, flush, For } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../src/table";

import {
  aggregationFn_sum,
  columnGroupingFeature,
  createExpandedRowModel,
  createGroupedRowModel,
  createTable,
  flexRender,
  rowAggregationFeature,
  rowExpandingFeature,
  tableFeatures,
} from "../src/table";

vi.setConfig({ testTimeout: 5000 });

interface Fruit {
  colour: string;
  name: string;
  weight: number;
}

interface TableSetup {
  grouping?: string[];
  nameSuffix?: () => string;
  onNameTemplateRun?: () => void;
}

type Section = "body" | "foot" | "head";

const features = tableFeatures({
  aggregationFns: { sum: aggregationFn_sum },
  columnGroupingFeature,
  expandedRowModel: createExpandedRowModel(),
  groupedRowModel: createGroupedRowModel(),
  rowAggregationFeature,
  rowExpandingFeature,
});

const FRUIT: Fruit[] = [
  { colour: "green", name: "pear", weight: 3 },
  { colour: "green", name: "apple", weight: 4 },
];

const createColumns = (
  setup: TableSetup,
): ColumnDef<typeof features, Fruit>[] => [
  {
    accessorKey: "colour",
    cell: (context) => `colour:${String(context.getValue())}`,
    footer: "Colour footer",
    header: "Colour header",
  },
  {
    accessorKey: "name",
    cell: (context) => {
      setup.onNameTemplateRun?.();
      return (
        <span>
          name:{String(context.getValue())}
          {setup.nameSuffix?.()}
        </span>
      );
    },
    footer: (context) => `footer:${context.column.id}`,
    header: (context) => `header:${context.column.id}`,
  },
  {
    accessorKey: "weight",
    aggregatedCell: (context) => `total:${String(context.getValue())}`,
    aggregationFn: "sum",
    cell: (context) => `weight:${String(context.getValue())}`,
  },
];

const renderFruitTable = (setup: TableSetup = {}): void => {
  render(() => {
    const table = createTable({
      columns: createColumns(setup),
      data: FRUIT,
      features,
      initialState: { expanded: true, grouping: setup.grouping ?? [] },
    });
    return (
      <div>
        <For each={table.getFlatHeaders()}>
          {(header) => (
            <div data-section="head">
              <table.FlexRender header={header} />
            </div>
          )}
        </For>
        <For each={table.getRowModel().rows}>
          {(row) => (
            <For each={row.getAllCells()}>
              {(cell) => (
                <div data-section="body">
                  <table.FlexRender cell={cell} />
                </div>
              )}
            </For>
          )}
        </For>
        <For each={table.getFooterGroups()[0]?.headers ?? []}>
          {(footer) => (
            <div data-section="foot">
              <table.FlexRender footer={footer} />
            </div>
          )}
        </For>
      </div>
    );
  });
};

const textsIn = (section: Section): string[] =>
  Array.from(
    document.querySelectorAll(`[data-section="${section}"]`),
    (element) => element.textContent,
  );

describe("flexRender", () => {
  it("returns a plain value as it is", () => {
    expect(flexRender("plain", {})).toBe("plain");
    expect(flexRender(undefined, {})).toBeUndefined();
  });

  it("calls a function template with the context", () => {
    expect(
      flexRender((context: { id: string }) => `id:${context.id}`, { id: "a" }),
    ).toBe("id:a");
  });
});

describe("the FlexRender component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders header, cell and footer templates, and the column id without a header", () => {
    renderFruitTable();

    expect(textsIn("head")).toStrictEqual([
      "Colour header",
      "header:name",
      "weight",
    ]);
    expect(textsIn("body")).toStrictEqual([
      "colour:green",
      "name:pear",
      "weight:3",
      "colour:green",
      "name:apple",
      "weight:4",
    ]);
    expect(textsIn("foot")).toStrictEqual(["Colour footer", "footer:name", ""]);
  });

  it("renders aggregated cells in a group row and nothing in a placeholder cell", () => {
    renderFruitTable({ grouping: ["colour"] });

    expect(textsIn("body")).toStrictEqual([
      "colour:green",
      "name:undefined",
      "total:7",
      "",
      "name:pear",
      "weight:3",
      "",
      "name:apple",
      "weight:4",
    ]);
  });

  it("runs a cell template once for each cell", () => {
    const onNameTemplateRun = vi.fn<() => void>();

    renderFruitTable({ onNameTemplateRun });

    expect(onNameTemplateRun).toHaveBeenCalledTimes(FRUIT.length);
  });

  it("keeps the JSX of a template reactive without running the template again", () => {
    const [nameSuffix, setNameSuffix] = createSignal("");
    const onNameTemplateRun = vi.fn<() => void>();
    renderFruitTable({ nameSuffix, onNameTemplateRun });

    setNameSuffix("!");
    flush();

    expect(textsIn("body")).toContain("name:pear!");
    expect(onNameTemplateRun).toHaveBeenCalledTimes(FRUIT.length);
  });
});

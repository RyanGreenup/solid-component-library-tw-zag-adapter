import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { FlamegraphProps } from "../src";

import { Flamegraph, foldedToFrame } from "../src";

vi.setConfig({ testTimeout: 10_000 });

const PROFILE = foldedToFrame({
  baseline: "main;handle;query 5\nmain;handle;render 3\nmain;gc 2",
});
const OTHER_PROFILE = foldedToFrame({ baseline: "start;work 4\nstart;idle 1" });
const DIFF_PROFILE = foldedToFrame({
  baseline: "a 3\ngone 1",
  comparison: "a 1\nfresh 1",
});

// Wide enough for the table and the graph to sit side by side
const Graph = (props: Partial<FlamegraphProps>): JSX.Element => (
  <div style={{ width: "1200px" }}>
    <Flamegraph data={PROFILE} {...props} />
  </div>
);

const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];

const one = (selector: string): HTMLElement => {
  const [element] = all(selector);
  if (element === undefined) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
};

const symbols = (): string[] =>
  all('[data-slot="flamegraph-symbol"]').map((symbol) => symbol.title);

const button = (name: string): HTMLElement =>
  one(`button[aria-label="${name}"]`);

const RESET = '[data-slot="flamegraph-header"] button[title]';
const CALLERS = '[data-slot="flamegraph-callers"]';
const CANVAS = '[data-slot="flamegraph-pane"] canvas';

describe("flamegraph", () => {
  afterEach(cleanup);

  it("lists the symbols by self value beside the graph", async () => {
    render(() => <Graph />);

    await vi.waitFor(() => {
      expect(symbols().slice(0, 3)).toStrictEqual(["query", "render", "gc"]);
    });

    expect(all(CANVAS)).toHaveLength(1);
    expect(one('[data-slot="flamegraph-metadata"]').textContent).toContain(
      "10 | 10 samples (Count)",
    );
  });

  it("filters the table once typing pauses", async () => {
    render(() => <Graph />);
    fireEvent.input(one('input[type="search"]'), {
      target: { value: "^(query|gc)$" },
    });

    await vi.waitFor(() => {
      expect(symbols()).toStrictEqual(["query", "gc"]);
    });
  });

  it("searches for exactly the symbol that is clicked, and back", async () => {
    const onTableSymbolClick = vi.fn<(symbol: string) => void>();
    render(() => <Graph onTableSymbolClick={onTableSymbolClick} />);
    await vi.waitFor(() => {
      expect(symbols()).toContain("render");
    });
    fireEvent.click(one('[data-slot="flamegraph-symbol"][title="render"]'));

    await vi.waitFor(() => {
      expect(symbols()).toStrictEqual(["render"]);
    });

    expect(onTableSymbolClick).toHaveBeenCalledWith("render");

    fireEvent.click(one('[data-slot="flamegraph-symbol"][title="render"]'));

    await vi.waitFor(() => {
      expect(symbols()).toHaveLength(6);
    });
  });

  it("shows the callers of a symbol until the view is reset", async () => {
    render(() => <Graph />);
    await vi.waitFor(() => {
      expect(symbols()).toContain("query");
    });

    expect(one(RESET)).toHaveProperty("disabled", true);

    fireEvent.click(button("Show in sandwich view"));

    await vi.waitFor(() => {
      expect(all(CALLERS)).toHaveLength(1);
    });

    expect(all(CANVAS)).toHaveLength(2);
    expect(button("Remove from sandwich view").ariaPressed).toBe("true");

    fireEvent.click(one(RESET));

    await vi.waitFor(() => {
      expect(all(CALLERS)).toHaveLength(0);
    });
  });

  it("drops the sandwich view when the profile changes", async () => {
    const [profile, setProfile] = createSignal(PROFILE);
    render(() => <Graph data={profile()} />);
    await vi.waitFor(() => {
      expect(symbols()).toContain("query");
    });
    fireEvent.click(button("Show in sandwich view"));
    await vi.waitFor(() => {
      expect(all(CALLERS)).toHaveLength(1);
    });
    setProfile(OTHER_PROFILE);

    await vi.waitFor(() => {
      expect(symbols().slice(0, 2)).toStrictEqual(["work", "idle"]);
    });

    expect(all(CALLERS)).toHaveLength(0);
  });

  it("shows one pane when the view says so", async () => {
    const onViewSelected = vi.fn<(view: string) => void>();
    render(() => <Graph onViewSelected={onViewSelected} />);
    await vi.waitFor(() => {
      expect(symbols()).toContain("query");
    });
    fireEvent.click(
      one('[data-slot="flamegraph-header"] input[value="flame"]'),
    );

    await vi.waitFor(() => {
      expect(all('[data-slot="flamegraph-table"]')).toHaveLength(0);
    });

    expect(onViewSelected).toHaveBeenCalledWith("flame");
    expect(all('[data-slot="flamegraph-pane"]')).toHaveLength(1);
  });

  it("shows only the graph when asked to", async () => {
    render(() => <Graph showFlameGraphOnly />);

    await vi.waitFor(() => {
      expect(all(CANVAS)).toHaveLength(1);
    });

    expect(all('[data-slot="flamegraph-header"]')).toHaveLength(0);
    expect(all('[data-slot="flamegraph-table"]')).toHaveLength(0);
  });

  it("has diff columns and a labeled scale for a diff profile", async () => {
    render(() => <Graph data={DIFF_PROFILE} />);

    await vi.waitFor(() => {
      expect(symbols()[0]).toBe("fresh");
    });

    expect(
      all('[data-slot="datatable-head"]').map((head) =>
        head.textContent.trim(),
      ),
    ).toStrictEqual(["", "Symbol", "Baseline", "Comparison", "Diff"]);
    expect(one('[data-slot="flamegraph-legend"]').textContent).toContain(
      "-100% (removed)",
    );
  });
});

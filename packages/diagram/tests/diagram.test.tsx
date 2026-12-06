import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/testing-library";
import ELK from "elkjs/lib/elk.bundled.js";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type {
  ElkLayouter,
  ElkNode,
  NodeMeta,
  NodeRenderProps,
  PanZoomApi,
  View,
} from "../src";

import { Diagram } from "../src";

vi.setConfig({ testTimeout: 5000 });

const node = (id: string): ElkNode => ({ height: 40, id, width: 80 });

const GRAPH: ElkNode = {
  children: [node("a"), node("b")],
  edges: [{ id: "a-b", sources: ["a"], targets: ["b"] }],
  id: "root",
  layoutOptions: { "elk.algorithm": "layered", "elk.direction": "RIGHT" },
};

const WITH_C: ElkNode = {
  ...GRAPH,
  children: [node("c"), node("a"), node("b")],
  edges: [
    { id: "a-b", sources: ["a"], targets: ["b"] },
    { id: "c-a", sources: ["c"], targets: ["a"] },
  ],
};

type LayoutSpy = ReturnType<typeof vi.fn<ElkLayouter["layout"]>>;

/** A real ELK whose `layout` calls can be counted. */
const spyElk = (): { layout: LayoutSpy } => {
  const elk = new ELK();
  return {
    layout: vi.fn<ElkLayouter["layout"]>(async (graph, args) => {
      const laidOut = await elk.layout(graph, args);
      return laidOut;
    }),
  };
};

type NodeRenderer = (props: NodeRenderProps) => JSX.Element;

/** A node renderer that draws the node's first meta line, or its id. */
const spyRenderer = (): ReturnType<typeof vi.fn<NodeRenderer>> =>
  vi.fn<NodeRenderer>((props) => (
    <text>{props.meta?.lines?.[0] ?? props.node.id}</text>
  ));

const nodeGroup = (container: HTMLElement, id: string): SVGGElement => {
  const group = container.querySelector<SVGGElement>(`[data-node-id="${id}"]`);
  if (group === null) {
    throw new Error(`Node "${id}" is not drawn yet`);
  }
  return group;
};

const nodeRect = (container: HTMLElement, id: string): SVGRectElement => {
  const rect = nodeGroup(container, id).querySelector("rect");
  if (rect === null) {
    throw new Error(`Node "${id}" has no rect yet`);
  }
  return rect;
};

describe("diagram", () => {
  it("draws the laid-out nodes and edges and leaves the graph alone", async () => {
    const { container } = render(() => <Diagram graph={GRAPH} />);

    await vi.waitFor(() => {
      expect(nodeGroup(container, "b").getAttribute("transform")).toMatch(
        /^translate\(\d/u,
      );
    });

    expect(container.querySelector("path[marker-end]")).not.toBeNull();
    expect(GRAPH.children?.[0]?.x).toBeUndefined();
  });

  it("redraws a node on a meta change without a new layout or a new render", async () => {
    const elk = spyElk();
    const renderNode = spyRenderer();
    const [meta, setMeta] = createSignal<Record<string, NodeMeta>>({});
    const { container } = render(() => (
      <Diagram graph={GRAPH} elk={elk} meta={meta()} renderNode={renderNode} />
    ));
    await vi.waitFor(() => {
      expect(nodeGroup(container, "a").textContent).toBe("a");
    });
    const before = nodeGroup(container, "a");

    setMeta({ a: { lines: ["renamed"] } });

    await vi.waitFor(() => {
      expect(nodeGroup(container, "a").textContent).toBe("renamed");
    });

    expect(nodeGroup(container, "a")).toBe(before);
    expect(renderNode).toHaveBeenCalledTimes(2);
    expect(elk.layout).toHaveBeenCalledOnce();
  });

  it("lays out again on a new graph and moves the existing elements", async () => {
    const elk = spyElk();
    const renderNode = spyRenderer();
    const [graph, setGraph] = createSignal(GRAPH);
    const { container } = render(() => (
      <Diagram graph={graph()} elk={elk} renderNode={renderNode} />
    ));
    await vi.waitFor(() => {
      expect(nodeGroup(container, "a")).toBeDefined();
    });
    const before = nodeGroup(container, "a");
    const transformBefore = before.getAttribute("transform");

    setGraph(WITH_C);

    await vi.waitFor(() => {
      expect(nodeGroup(container, "c")).toBeDefined();
    });

    expect(nodeGroup(container, "a")).toBe(before);
    expect(before.getAttribute("transform")).not.toBe(transformBefore);
    expect(renderNode).toHaveBeenCalledTimes(3);
    expect(elk.layout).toHaveBeenCalledTimes(2);
  });

  it("lays out again when the layout options change", async () => {
    const elk = spyElk();
    const [direction, setDirection] = createSignal("RIGHT");
    const { container } = render(() => (
      <Diagram
        graph={{ ...GRAPH, layoutOptions: {} }}
        elk={elk}
        layoutOptions={{ "elk.direction": direction() }}
      />
    ));
    await vi.waitFor(() => {
      expect(nodeGroup(container, "b")).toBeDefined();
    });
    const before = nodeGroup(container, "b").getAttribute("transform");

    setDirection("DOWN");

    await vi.waitFor(() => {
      expect(nodeGroup(container, "b").getAttribute("transform")).not.toBe(
        before,
      );
    });

    expect(elk.layout).toHaveBeenCalledTimes(2);
  });

  it("gives each diagram its own arrow marker", async () => {
    const { container } = render(() => (
      <>
        <Diagram graph={GRAPH} />
        <Diagram graph={GRAPH} />
      </>
    ));

    await vi.waitFor(() => {
      expect(container.querySelectorAll("marker")).toHaveLength(2);
    });

    const ids = [...container.querySelectorAll("marker")].map(
      (marker) => marker.id,
    );

    expect(new Set(ids).size).toBe(2);
  });

  it("paints from the design-system tokens", async () => {
    document.documentElement.style.setProperty("--card", "rgb(1, 2, 3)");
    const { container } = render(() => <Diagram graph={GRAPH} />);

    const fill = await vi.waitFor(
      () => getComputedStyle(nodeRect(container, "a")).fill,
    );

    expect(fill).toBe("rgb(1, 2, 3)");

    document.documentElement.style.removeProperty("--card");
  });

  it("zooms by changing only the viewBox, and resets through the api", async () => {
    const elk = spyElk();
    const renderNode = spyRenderer();
    const views: View[] = [];
    const captured: { api?: PanZoomApi } = {};
    const { container } = render(() => (
      <Diagram
        graph={GRAPH}
        elk={elk}
        renderNode={renderNode}
        api={(api) => {
          captured.api = api;
        }}
        onViewChange={(view) => {
          views.push(view);
        }}
      />
    ));
    const svg = await vi.waitFor(() => {
      const found = container.querySelector("svg");

      expect(found?.getAttribute("viewBox")).toMatch(/^0 0 \d/u);
      expect(captured.api).toBeDefined();

      return found;
    });
    const whole = svg?.getAttribute("viewBox");

    svg?.dispatchEvent(
      new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 }),
    );

    await vi.waitFor(() => {
      expect(svg?.getAttribute("viewBox")).not.toBe(whole);
    });

    expect(views.at(-1)?.k).toBeGreaterThan(1);
    expect(renderNode).toHaveBeenCalledTimes(2);
    expect(elk.layout).toHaveBeenCalledOnce();

    captured.api?.reset();

    await vi.waitFor(() => {
      expect(svg?.getAttribute("viewBox")).toBe(whole);
    });
  });

  it("follows a controlled view", async () => {
    const [view, setView] = createSignal<View>({ k: 2, x: 10, y: 20 });
    const { container } = render(() => <Diagram graph={GRAPH} view={view()} />);

    await vi.waitFor(() => {
      expect(container.querySelector("svg")?.getAttribute("viewBox")).toMatch(
        /^10 20 /u,
      );
    });

    setView({ k: 1, x: 0, y: 0 });

    await vi.waitFor(() => {
      expect(container.querySelector("svg")?.getAttribute("viewBox")).toMatch(
        /^0 0 /u,
      );
    });
  });
});

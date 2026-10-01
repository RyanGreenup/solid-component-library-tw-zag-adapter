import type { ElkNode, LayoutOptions } from "elkjs/lib/elk-api";

/** The part of an ELK instance the diagram uses; the worker build fits too. */
interface ElkLayouter {
  layout: (
    graph: ElkNode,
    args?: { layoutOptions?: LayoutOptions },
  ) => Promise<ElkNode>;
}

const holder: { bundled?: Promise<ElkLayouter> } = {};

// Loaded on first use, so a caller that injects the worker build never
// downloads the bundled one
const loadBundledElk = async (): Promise<ElkLayouter> => {
  const { default: Elk } = await import("elkjs/lib/elk.bundled.js");
  return new Elk();
};

const bundledElk = async (): Promise<ElkLayouter> => {
  holder.bundled ??= loadBundledElk();
  const elk = await holder.bundled;
  return elk;
};

/**
 * Lays a graph out. ELK writes positions into the graph it is given, so it
 * gets a copy and the caller's graph is left alone.
 *
 * @param graph - The graph to lay out.
 * @param layoutOptions - Options for the whole layout; the graph's own win.
 * @param elk - The ELK instance to use; the bundled build by default.
 * @returns The copy of the graph, with positions and edge sections.
 */
async function runLayout(
  graph: ElkNode,
  layoutOptions?: LayoutOptions,
  elk?: ElkLayouter,
): Promise<ElkNode> {
  const layouter = elk ?? (await bundledElk());
  return layouter.layout(
    structuredClone(graph),
    layoutOptions === undefined ? {} : { layoutOptions },
  );
}

export { runLayout };
export type { ElkLayouter };

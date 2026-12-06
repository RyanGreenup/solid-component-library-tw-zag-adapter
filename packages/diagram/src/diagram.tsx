import type { JSX } from "@solidjs/web";
import type { ElkNode, LayoutOptions } from "elkjs/lib/elk-api";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import { createMemo, createUniqueId, For, Loading } from "solid-js";

import type { ElkLayouter } from "./core/elk";
import type { Band, BandBox } from "./core/flatten";
import type { PanZoomApi, View } from "./pan-zoom-svg";
import type {
  EdgeRenderProps,
  GroupRenderProps,
  NodeMeta,
  NodeRenderProps,
} from "./renderers";

import { COLORS } from "./constants";
import { runLayout } from "./core/elk";
import { bandBoxes, edgePath, flatten } from "./core/flatten";
import { PanZoomSvg } from "./pan-zoom-svg";
import { chartAccent, EdgePath, GroupBox, NodeBox } from "./renderers";

/** Props of `Diagram`. */
interface DiagramProps {
  /** Colour for a `NodeMeta.group`; the chart tokens by default. */
  accentFor?: (group: string) => string | undefined;
  /** Receives `fit()` and `reset()` once the diagram is laid out. */
  api?: (api: PanZoomApi) => void;
  /** Labelled boxes drawn behind sets of top-level nodes. */
  bands?: readonly Band[];
  class?: string;
  defaultView?: View;
  /** The ELK instance to lay out with, e.g. the Web Worker build. */
  elk?: ElkLayouter;
  /** Shown until the first layout is ready. */
  fallback?: JSX.Element;
  /**
   * The graph to lay out. A new graph object runs the layout again; the
   * object itself is never changed.
   */
  graph: ElkNode;
  /** ELK options for the whole layout; the graph's own options win. */
  layoutOptions?: LayoutOptions;
  maxHeight?: string;
  /** What to draw for each node, by node id. Changing it does not lay out. */
  meta?: Readonly<Record<string, NodeMeta>>;
  onViewChange?: (view: View) => void;
  renderEdge?: Component<EdgeRenderProps>;
  renderGroup?: Component<GroupRenderProps>;
  renderNode?: Component<NodeRenderProps>;
  /** Colour for a `NodeMeta.tag` pill. */
  tagColorFor?: (tag: string) => string | undefined;
  view?: View;
}

const translate = (at: { x: number; y: number }): string =>
  `translate(${String(at.x)},${String(at.y)})`;

function ArrowMarker(props: Readonly<{ id: string }>): JSX.Element {
  return (
    <defs>
      <marker
        id={props.id}
        viewBox="0 0 10 10"
        refX="10"
        refY="5"
        markerWidth="8"
        markerHeight="8"
        orient="auto-start-reverse"
      >
        <path d="M0,0 L10,5 L0,10 z" fill={COLORS.edge} />
      </marker>
    </defs>
  );
}

function Bands(props: Readonly<{ boxes: readonly BandBox[] }>): JSX.Element {
  return (
    <For each={props.boxes} keyed={(box) => box.label}>
      {(box) => (
        <g data-band={box().label} transform={translate(box())}>
          <rect
            width={box().width}
            height={box().height}
            rx="8"
            fill={COLORS.bandFill}
            stroke={COLORS.bandStroke}
            stroke-dasharray="6 3"
          />
          <text
            x="12"
            y="18"
            font-size="13"
            font-weight="700"
            fill={COLORS.strong}
          >
            {box().label}
          </text>
        </g>
      )}
    </For>
  );
}

/**
 * A graph laid out by ELK and drawn as SVG, with pan and zoom. Elements are
 * keyed by id, so a new layout moves the existing elements.
 */
function Diagram(props: Readonly<DiagramProps>): JSX.Element {
  const markerId = createUniqueId();
  // Reads only what the layout depends on, so nothing else runs it again
  const layout = createMemo(() =>
    runLayout(props.graph, props.layoutOptions, props.elk),
  );
  const flat = createMemo(() => flatten(layout()));
  const boxes = createMemo(() => bandBoxes(layout(), props.bands ?? []));
  const Node = dynamic(() => props.renderNode ?? NodeBox);
  const Group = dynamic(() => props.renderGroup ?? GroupBox);
  const Edge = dynamic(() => props.renderEdge ?? EdgePath);
  const accent = (meta: NodeMeta | undefined): string | undefined =>
    meta?.group === undefined
      ? undefined
      : (props.accentFor ?? chartAccent)(meta.group);
  const tagColor = (meta: NodeMeta | undefined): string | undefined =>
    meta?.tag === undefined ? undefined : props.tagColorFor?.(meta.tag);

  return (
    <Loading fallback={props.fallback}>
      <PanZoomSvg
        width={layout().width ?? 0}
        height={layout().height ?? 0}
        api={props.api}
        class={props.class}
        defaultView={props.defaultView}
        maxHeight={props.maxHeight}
        onViewChange={props.onViewChange}
        view={props.view}
      >
        <ArrowMarker id={markerId} />
        <Bands boxes={boxes()} />
        <For each={flat().groups} keyed={(placed) => placed.node.id}>
          {(placed) => (
            <g data-group-id={placed().node.id} transform={translate(placed())}>
              <Group
                node={placed().node}
                meta={props.meta?.[placed().node.id]}
              />
            </g>
          )}
        </For>
        <For each={flat().edges} keyed={(placed) => placed.edge.id}>
          {(placed) => (
            <Edge
              edge={placed().edge}
              path={edgePath(placed())}
              origin={{ x: placed().ox, y: placed().oy }}
              markerEnd={`url(#${markerId})`}
            />
          )}
        </For>
        <For each={flat().leaves} keyed={(placed) => placed.node.id}>
          {(placed) => (
            <g data-node-id={placed().node.id} transform={translate(placed())}>
              <Node
                node={placed().node}
                meta={props.meta?.[placed().node.id]}
                accent={accent(props.meta?.[placed().node.id])}
                tagColor={tagColor(props.meta?.[placed().node.id])}
              />
            </g>
          )}
        </For>
      </PanZoomSvg>
    </Loading>
  );
}

export { Diagram };
export type { DiagramProps };

import type { Component } from "solid-js";

import ZoomInIcon from "@lucide/solid/icons/zoom-in";
import ZoomOutIcon from "@lucide/solid/icons/zoom-out";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { cn } from "cn";
import { Show } from "solid-js";

import type { DiagramEdgeShape, DiagramNodeShape } from "./geometry";

import { splinePath, truncate } from "./geometry";

const CHAR_WIDTH = 7.4;
const TEXT_INSET = 24;
const CONTAINER_TITLE_INSET = 12;
const CONTAINER_TITLE_BASELINE = 22;
const LABEL_BASELINE = 13;
const ZOOM_STEP = 1.25;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 3;
const PERCENT = 100;

/** Zoom level, or "fit" to scale the diagram to the available width. */
type Zoom = number | "fit";

interface ToolbarProps {
  zoom: Zoom;
  onZoom: (zoom: Zoom) => void;
  hasSelection: boolean;
  onClear: (() => void) | undefined;
}

interface MarkerProps {
  id: string;
  active: boolean;
}

interface ContainerProps {
  node: DiagramNodeShape;
}

interface EdgeProps {
  edge: DiagramEdgeShape;
  active: boolean;
  dimmed: boolean;
  markerId: string;
}

interface NodeProps {
  node: DiagramNodeShape;
  selected: boolean;
  dimmed: boolean;
  onSelect: ((fqn: string) => void) | undefined;
  onClear: (() => void) | undefined;
}

function characterBudget(width: number): number {
  return Math.max(1, Math.floor((width - TEXT_INSET) / CHAR_WIDTH));
}

function zoomLabel(zoom: Zoom): string {
  return zoom === "fit" ? "Fit to width" : `${Math.round(zoom * PERCENT)}%`;
}

function scaled(zoom: Zoom, factor: number): number {
  const base = zoom === "fit" ? 1 : zoom;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, base * factor));
}

const Toolbar: Component<ToolbarProps> = (props) => (
  <div
    class="flex flex-wrap items-center gap-2"
    role="toolbar"
    aria-label="Diagram controls"
    data-slot="likec4-diagram-toolbar"
  >
    <Button
      size="sm"
      variant={props.zoom === "fit" ? "secondary" : "outline"}
      aria-pressed={props.zoom === "fit" ? "true" : "false"}
      onClick={() => {
        props.onZoom("fit");
      }}
    >
      Fit
    </Button>
    <Button
      size="icon-sm"
      variant="outline"
      aria-label="Zoom out"
      onClick={() => {
        props.onZoom(scaled(props.zoom, 1 / ZOOM_STEP));
      }}
    >
      <ZoomOutIcon />
    </Button>
    <Button
      size="icon-sm"
      variant="outline"
      aria-label="Zoom in"
      onClick={() => {
        props.onZoom(scaled(props.zoom, ZOOM_STEP));
      }}
    >
      <ZoomInIcon />
    </Button>
    <span class="text-xs text-muted-foreground">{zoomLabel(props.zoom)}</span>
    <Show when={props.hasSelection}>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          props.onClear?.();
        }}
      >
        Clear selection
      </Button>
    </Show>
  </div>
);

const Marker: Component<MarkerProps> = (props) => (
  <marker
    id={props.id}
    viewBox="0 0 10 10"
    refX="9"
    refY="5"
    markerWidth="7"
    markerHeight="7"
    orient="auto-start-reverse"
  >
    <path
      class={props.active ? "fill-primary" : "fill-muted-foreground"}
      d="M 0 0 L 10 5 L 0 10 z"
    />
  </marker>
);

const Container: Component<ContainerProps> = (props) => (
  <g data-slot="likec4-diagram-container" data-color={props.node.color}>
    <rect
      class="fill-transparent stroke-border stroke-[1.5] [stroke-dasharray:6_4]"
      x={props.node.x}
      y={props.node.y}
      width={props.node.width}
      height={props.node.height}
      rx="10"
    />
    <text
      class="fill-muted-foreground text-[13px] font-semibold"
      x={props.node.x + CONTAINER_TITLE_INSET}
      y={props.node.y + CONTAINER_TITLE_BASELINE}
    >
      {truncate(props.node.title, characterBudget(props.node.width))}
    </text>
  </g>
);

const Edge: Component<EdgeProps> = (props) => (
  <g
    class={cn("transition-opacity", props.dimmed && "opacity-20")}
    data-slot="likec4-diagram-edge"
    data-active={props.active ? "" : undefined}
    data-dimmed={props.dimmed ? "" : undefined}
  >
    <path
      class={cn(
        "fill-none",
        props.active
          ? "stroke-primary stroke-[2.5]"
          : "stroke-muted-foreground stroke-[1.5]",
      )}
      d={splinePath(props.edge.points)}
      marker-end={`url(#${props.markerId})`}
    />
    <Show when={props.edge.label}>
      {(label) => (
        <Show when={props.edge.labelBBox}>
          {(box) => (
            <text
              class="fill-muted-foreground text-xs"
              x={box().x}
              y={box().y + LABEL_BASELINE}
            >
              {label()}
            </text>
          )}
        </Show>
      )}
    </Show>
  </g>
);

// A node is a coloured box sized by the layout, not one of the design
// system's buttons: it keeps a native button for the keyboard and the name.
const Node: Component<NodeProps> = (props) => (
  <foreignObject
    class={cn(
      "overflow-visible transition-opacity",
      props.dimmed && "opacity-30",
    )}
    data-slot="likec4-diagram-node"
    data-color={props.node.color}
    data-selected={props.selected ? "" : undefined}
    data-dimmed={props.dimmed ? "" : undefined}
    x={props.node.x}
    y={props.node.y}
    width={props.node.width}
    height={props.node.height}
  >
    <button
      type="button"
      class={cn(
        "flex size-full cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg px-2.5 py-1 text-center text-sm leading-tight outline-none ring-offset-2 ring-offset-background hover:ring-2 hover:ring-ring/50 focus-visible:ring-2 focus-visible:ring-ring",
        props.node.color === "muted"
          ? "bg-secondary text-secondary-foreground"
          : "bg-primary text-primary-foreground",
        props.selected && "ring-2 ring-ring hover:ring-ring",
      )}
      title={props.node.title}
      aria-pressed={props.selected ? "true" : "false"}
      onClick={() => {
        const fqn = props.node.modelRef;
        if (fqn === undefined) {
          props.onClear?.();
        } else {
          props.onSelect?.(fqn);
        }
      }}
    >
      <span class="line-clamp-2 font-semibold wrap-anywhere">
        {props.node.title}
      </span>
      <Show when={props.node.technology}>
        {(technology) => (
          <span class="max-w-full truncate text-[11px] opacity-85">
            {technology()}
          </span>
        )}
      </Show>
    </button>
  </foreignObject>
);

export { Container, Edge, Marker, Node, Toolbar };
export type { Zoom };

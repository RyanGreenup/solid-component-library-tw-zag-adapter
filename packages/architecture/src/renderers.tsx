import type {
  EdgeRenderProps,
  ElkLabel,
  GroupRenderProps,
  NodeRenderProps,
} from "@ryangreenup/diagram";
import type { JSX } from "@solidjs/web";
import type { Accessor, Component } from "solid-js";

import { Show } from "solid-js";

import type { ArchRelationship } from "./schema";
import type { ViewModel } from "./view-model";

import { CompoundCard, NodeCard } from "./node-cards";
import { RegionBox } from "./region-box";

/** The renderers of one view, which read the view model as it changes. */
interface ViewRenderers {
  renderEdge: Component<EdgeRenderProps>;
  renderGroup: Component<GroupRenderProps>;
  renderNode: Component<NodeRenderProps>;
}

// A relationship: dashed when asynchronous, with its label on a backing
function RelationshipEdge(
  props: Readonly<EdgeRenderProps & { model: Accessor<ViewModel> }>,
): JSX.Element {
  const relationship = (): ArchRelationship | undefined =>
    props.model().relationships.get(props.edge.id ?? "");
  const label = (): ElkLabel | undefined => props.edge.labels?.[0];
  return (
    <g data-relationship={props.edge.id}>
      <path
        d={props.path}
        fill="none"
        stroke="var(--muted-foreground, #777)"
        stroke-width="1.3"
        stroke-dasharray={
          relationship()?.mode === "asynchronous" ? "5 4" : undefined
        }
        marker-end={props.markerEnd}
      />
      <Show when={label()}>
        {(shown) => (
          <g
            transform={`translate(${String(props.origin.x + (shown().x ?? 0))},${String(props.origin.y + (shown().y ?? 0))})`}
          >
            <rect
              width={shown().width}
              height={shown().height}
              rx="4"
              fill="var(--background, #fff)"
              opacity="0.9"
            />
            <text
              x={(shown().width ?? 0) / 2}
              y={(shown().height ?? 0) / 2}
              text-anchor="middle"
              dominant-baseline="central"
              font-size="10"
              fill="var(--muted-foreground, #555)"
            >
              {shown().text}
            </text>
          </g>
        )}
      </Show>
    </g>
  );
}

/**
 * The renderers that draw a view in the architecture's visual grammar. They
 * read `model` as it changes, so make them once per view component.
 *
 * @param model - The current view model.
 * @returns Node, group and edge renderers for `Diagram`.
 */
function createViewRenderers(model: Accessor<ViewModel>): ViewRenderers {
  return {
    renderEdge: (props) => <RelationshipEdge {...props} model={model} />,
    renderGroup: (props) => (
      <Show
        when={model().regions.get(props.node.id)}
        fallback={
          <CompoundCard
            model={model}
            id={props.node.id}
            width={props.node.width ?? 0}
            height={props.node.height ?? 0}
          />
        }
      >
        {(region) => (
          <RegionBox
            region={region()}
            width={props.node.width ?? 0}
            height={props.node.height ?? 0}
            topDown={model().view.direction === "top-down"}
          />
        )}
      </Show>
    ),
    renderNode: (props) => (
      <NodeCard
        model={model}
        id={props.node.id}
        width={props.node.width ?? 0}
        height={props.node.height ?? 0}
      />
    ),
  };
}

export { createViewRenderers };
export type { ViewRenderers };

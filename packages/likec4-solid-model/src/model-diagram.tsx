import type { Accessor, Component } from "solid-js";

import { ScrollArea } from "@ryangreenup/zag-framework-adapter-scroll-area";
import { cn } from "cn";
import { createMemo, createSignal, createUniqueId, For } from "solid-js";

import type { Zoom } from "./diagram-parts";
import type { DiagramShape, Neighborhood } from "./geometry";

import { Container, Edge, Marker, Node, Toolbar } from "./diagram-parts";
import { neighborhood, paddedViewBox, paintOrder } from "./geometry";

const PADDING = 16;

interface Highlight {
  selectedNodes: Accessor<ReadonlySet<string>>;
  highlighted: Accessor<Neighborhood>;
  hasSelection: Accessor<boolean>;
}

/**
 * Derives which nodes show the selected element and what connects to them.
 * @param view - The rendered view.
 * @param selected - The selected element name.
 * @returns Accessors for the selected nodes and their neighborhood.
 */
function createHighlight(
  view: Accessor<DiagramShape>,
  selected: Accessor<string | undefined>,
): Highlight {
  const selectedNodes = createMemo(
    () =>
      new Set(
        view()
          .nodes.filter(
            (node) =>
              node.modelRef !== undefined && node.modelRef === selected(),
          )
          .map((node) => node.id),
      ),
  );
  const highlighted = createMemo(() =>
    neighborhood(view().edges, selectedNodes()),
  );
  const hasSelection = createMemo(() => selectedNodes().size > 0);
  return { selectedNodes, highlighted, hasSelection };
}

/** Props for {@link ModelDiagram}. */
interface ModelDiagramProps {
  /** A layouted view, such as `viewModel.$layouted`. */
  view: DiagramShape;
  /** Fully qualified name of the selected element, or undefined for none. */
  selected: string | undefined;
  /** Called with the name of the element whose node was chosen. */
  onSelect?: (fqn: string) => void;
  /** Called when the selection should be cleared. */
  onClear?: () => void;
  /** Accessible name of the diagram. */
  label?: string;
  /** Class names for the outer element. */
  class?: string;
}

/**
 * Renders a layouted LikeC4 view as SVG with Solid, in a scroll area under
 * a zoom toolbar. Nodes are buttons, so they work with the pointer and the
 * keyboard. The edges and nodes
 * connected to the selection stay highlighted while the rest dims.
 * @param props - The view, the selection and its change handlers.
 * @returns The diagram with its zoom toolbar.
 */
const ModelDiagram: Component<ModelDiagramProps> = (props) => {
  const markerId = createUniqueId();
  const activeMarkerId = createUniqueId();
  const [zoom, setZoom] = createSignal<Zoom>("fit");

  const { selectedNodes, highlighted, hasSelection } = createHighlight(
    () => props.view,
    () => props.selected,
  );
  const ordered = createMemo(() => paintOrder(props.view.nodes));
  const containers = createMemo(() =>
    ordered().filter((node) => node.children.length > 0),
  );
  const leaves = createMemo(() =>
    ordered().filter((node) => node.children.length === 0),
  );
  const svgWidth = (): string => {
    const current = zoom();
    return current === "fit"
      ? "100%"
      : `${props.view.bounds.width * current}px`;
  };

  return (
    <div class={cn("grid gap-2", props.class)} data-slot="likec4-diagram">
      <Toolbar
        zoom={zoom()}
        onZoom={(next) => {
          setZoom(next);
        }}
        hasSelection={hasSelection()}
        onClear={props.onClear}
      />
      <ScrollArea class="max-h-[75vh] rounded-lg border border-border bg-background">
        <svg
          class="block h-auto"
          aria-label={props.label ?? "Architecture diagram"}
          viewBox={paddedViewBox(props.view.bounds, PADDING)}
          style={{ width: svgWidth() }}
        >
          <defs>
            <Marker id={markerId} active={false} />
            <Marker id={activeMarkerId} active />
          </defs>
          <For each={containers()}>{(node) => <Container node={node} />}</For>
          <For each={props.view.edges}>
            {(edge) => (
              <Edge
                edge={edge}
                active={highlighted().edges.has(edge.id)}
                dimmed={hasSelection() && !highlighted().edges.has(edge.id)}
                markerId={
                  highlighted().edges.has(edge.id) ? activeMarkerId : markerId
                }
              />
            )}
          </For>
          <For each={leaves()}>
            {(node) => (
              <Node
                node={node}
                selected={selectedNodes().has(node.id)}
                dimmed={hasSelection() && !highlighted().nodes.has(node.id)}
                onSelect={props.onSelect}
                onClear={props.onClear}
              />
            )}
          </For>
        </svg>
      </ScrollArea>
    </div>
  );
};

export { ModelDiagram };
export type { ModelDiagramProps };

import type { Component } from "solid-js";

import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "@ryangreenup/zag-framework-adapter-segment-group";
import { cn } from "cn";
import { createMemo, createSignal, For, Show } from "solid-js";

import type { LayoutedModel } from "./types";

import { ElementDetails } from "./element-details";
import { ElementSearch } from "./element-search";
import { ModelDiagram } from "./model-diagram";

/** Props for {@link ModelExplorer}. */
interface ModelExplorerProps {
  model: LayoutedModel;
  /** View to show first; defaults to the model's first view. */
  initialViewId?: string;
  /** Class names for the outer element. */
  class?: string;
}

interface ViewSwitcherProps {
  views: readonly { readonly id: string; readonly titleOrId: string }[];
  viewId: string | undefined;
  onSelect: (viewId: string) => void;
}

/** One segment per view. The group wraps when the views do not fit a row. */
const ViewSwitcher: Component<ViewSwitcherProps> = (props) => (
  <SegmentGroup
    aria-label="Views"
    class="w-fit max-w-full flex-wrap rounded-lg p-1"
    value={props.viewId}
    onValueChange={(details) => {
      if (typeof details.value === "string") {
        props.onSelect(details.value);
      }
    }}
  >
    <For each={props.views}>
      {(item) => (
        <SegmentGroupItem class="px-3 py-1.5" value={item.id}>
          <SegmentGroupItemText>{item.titleOrId}</SegmentGroupItemText>
        </SegmentGroupItem>
      )}
    </For>
  </SegmentGroup>
);

/**
 * Combines a view switcher, a view diagram, element search and element
 * details around one shared selection. Choosing an element anywhere highlights it in the
 * diagram and shows its details; views linked from the details open in the
 * diagram.
 * @param props - The model and the view to start on.
 * @returns The explorer.
 */
const ModelExplorer: Component<ModelExplorerProps> = (props) => {
  const views = createMemo(() => [...props.model.views()]);
  const elements = createMemo(() => [...props.model.elements()]);
  const [viewId, setViewId] = createSignal<string | undefined>(
    () => props.initialViewId ?? views()[0]?.id,
  );
  const [selected, setSelected] = createSignal<string>();

  const view = createMemo(() => {
    const id = viewId();
    return id === undefined ? undefined : props.model.findView(id);
  });
  const selectedElement = createMemo(() => {
    const fqn = selected();
    const element =
      fqn === undefined ? undefined : props.model.findElement(fqn);
    return element ?? undefined;
  });
  const select = (fqn: string): void => {
    setSelected(fqn);
  };
  const clear = (): void => {
    setSelected();
  };

  return (
    <section class={cn("grid gap-4", props.class)} data-slot="likec4-explorer">
      <ViewSwitcher
        views={views()}
        viewId={viewId()}
        onSelect={(id) => {
          setViewId(id);
        }}
      />
      <Show
        when={view()}
        fallback={
          <p class="text-sm text-muted-foreground">
            This view is not in the model.
          </p>
        }
      >
        {(current) => (
          <>
            <Show when={current().description.text}>
              {(text) => <p class="text-sm text-muted-foreground">{text()}</p>}
            </Show>
            <ModelDiagram
              view={current().$layouted}
              label={current().titleOrId}
              selected={selected()}
              onSelect={select}
              onClear={clear}
            />
          </>
        )}
      </Show>
      <div class="grid grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] items-start gap-4">
        <ElementSearch
          elements={elements()}
          selected={selected()}
          onSelect={select}
        />
        <ElementDetails
          element={selectedElement()}
          onSelectElement={select}
          onSelectView={(id) => {
            setViewId(id);
          }}
        />
      </div>
    </section>
  );
};

export { ModelExplorer };
export type { ModelExplorerProps };

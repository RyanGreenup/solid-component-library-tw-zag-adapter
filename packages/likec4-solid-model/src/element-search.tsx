import type { Component } from "solid-js";

import { SearchableList } from "@ryangreenup/zag-framework-adapter-combobox";
import { Show } from "solid-js";

import type { ModelElement } from "./types";

const ROW_HEIGHT = 48;

/** The text the search matches: title, kind, technology and name. */
function searchText(element: ModelElement): string {
  return [element.title, element.kind, element.technology, element.id]
    .filter((field): field is string => typeof field === "string")
    .join(" ");
}

/** Props for {@link ElementSearch}. */
interface ElementSearchProps {
  /** Elements to search, such as `[...model.elements()]`. */
  elements: readonly ModelElement[];
  /** Fully qualified name of the selected element, or undefined for none. */
  selected: string | undefined;
  /** Called with the name of the chosen element. */
  onSelect?: (fqn: string) => void;
  /** Height of the result list in pixels (default 288). */
  listHeight?: number;
  /** Class names for the outer element. */
  class?: string;
}

/**
 * Lists model elements in the design system's searchable list, which
 * matches the search text against their title, kind, technology and name.
 * The list is virtualized, so it takes every element of a large model.
 * @param props - The elements, the selection and its change handler.
 * @returns A search field with its results.
 */
const ElementSearch: Component<ElementSearchProps> = (props) => (
  <SearchableList<ModelElement>
    class={props.class}
    items={props.elements}
    itemToString={searchText}
    itemToValue={(element) => element.id}
    label="Search elements"
    placeholder="Name, kind or technology"
    emptyText="No elements match."
    itemHeight={ROW_HEIGHT}
    listHeight={props.listHeight}
    value={props.selected === undefined ? [] : [props.selected]}
    onSelect={(details) => {
      props.onSelect?.(details.itemValue);
    }}
  >
    {(element) => (
      <span class="grid min-w-0 text-start">
        <span class="truncate font-medium">{element.title}</span>
        <span class="truncate text-xs text-muted-foreground">
          {element.kind}
          <Show when={element.technology}>
            {(technology) => <> - {technology()}</>}
          </Show>
        </span>
      </span>
    )}
  </SearchableList>
);

export { ElementSearch };
export type { ElementSearchProps };

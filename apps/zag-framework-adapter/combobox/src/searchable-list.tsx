/**
 * An always-open combobox: a search bar above a virtualized list of options
 * that it filters. The rows come from TanStack Virtual, through
 * `@ryangreenup/tanstack-solid/virtual`.
 */
import type { JSX } from "@solidjs/web";
import type {
  CollectionItem,
  HighlightChangeDetails,
  SelectionDetails,
  ValueChangeDetails,
} from "@zag-js/combobox";
import type { Accessor } from "solid-js";

import { cn } from "cn";
import { Show, createMemo, createSignal } from "solid-js";

import type { ListCollection } from "./combobox-root.jsx";

import { ComboboxEmpty } from "./combobox-items.jsx";
import { ComboboxContentElement } from "./combobox-popup.jsx";
import { Combobox, createListCollection } from "./combobox-root.jsx";
import { ComboboxLabel } from "./combobox.jsx";
import {
  CursorSync,
  SearchBar,
  SearchableListList,
  VirtualRows,
  createRowVirtualizer,
  scrollToRow,
} from "./searchable-list-parts.jsx";

const DEFAULT_ITEM_HEIGHT = 32;
const DEFAULT_LIST_HEIGHT = 288;

/** What `onSelect` receives: the machine's selection details plus the option. */
interface SearchableListSelectDetails<T> extends SelectionDetails {
  /** The option that was picked, found by `itemToValue`. */
  item: T | undefined;
}

interface SearchableListProps<T extends CollectionItem> {
  /** Every option; the search bar filters them by their text. */
  items: readonly T[];
  /**
   * The text shown for an option and matched by the search.
   *
   * @default String(item)
   */
  itemToString?: ((item: T) => string) | undefined;
  /**
   * The value an option selects.
   *
   * @default itemToString(item)
   */
  itemToValue?: ((item: T) => string) | undefined;
  /** Whether an option can not be selected. */
  isItemDisabled?: ((item: T) => boolean) | undefined;
  /** Renders the content of a row. Shows the option's text by default. */
  children?: ((item: T) => JSX.Element) | undefined;
  label?: JSX.Element;
  /** @default "Search..." */
  placeholder?: string | undefined;
  /** Shown when the search matches no option. */
  emptyText?: JSX.Element;
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  onValueChange?: ((details: ValueChangeDetails<T>) => void) | undefined;
  /**
   * Called when the cursor moves to another option, by arrow keys, pointer
   * or a search that changes the first match. `highlightedItem` is null
   * when no option is under the cursor. This is not the selection: see
   * `onValueChange`.
   */
  onHighlightChange?:
    | ((details: HighlightChangeDetails<T>) => void)
    | undefined;
  /**
   * The value of the option under the cursor, to move the cursor from
   * outside; empty text puts the cursor on no option. Pair it with
   * `onHighlightChange`. The list scrolls to an option that is out of view.
   * Leave it out to let the list own the cursor.
   */
  highlightedValue?: string | undefined;
  /**
   * Selects the option under the cursor each time the cursor moves, as in
   * a list whose selection follows focus. The selected tick is hidden,
   * since the cursor already marks the selected option.
   *
   * @default false
   */
  selectionFollowsCursor?: boolean | undefined;
  /**
   * Called each time an option is picked, by click or Enter. Use
   * `onValueChange` to follow the selection itself.
   */
  onSelect?: ((details: SearchableListSelectDetails<T>) => void) | undefined;
  multiple?: boolean | undefined;
  disabled?: boolean | undefined;
  name?: string | undefined;
  /**
   * The height of each row in pixels. Rows are not measured, so the row
   * content must fit this height.
   *
   * @default 32
   */
  itemHeight?: number | undefined;
  /**
   * The height of the scrolling list in pixels.
   *
   * @default 288
   */
  listHeight?: number | undefined;
  class?: string | undefined;
}

/**
 * Maps the public cursor value to Zag's: empty text is no option under the
 * cursor, which Zag spells `null`, and undefined leaves the cursor to Zag.
 *
 * @param value - The public cursor value.
 * @returns The machine's.
 */
const toZagHighlight = (
  value: string | undefined,
): string | null | undefined =>
  value === ""
    ? // oxlint-disable-next-line unicorn/no-null -- the machine's "no option"
      null
    : value;

/**
 * The options that match the search text, and their collection.
 *
 * @param props - The list's props.
 * @param query - The search text.
 * @returns The matches, their collection, and how to read an option.
 */
const createMatches = <T extends CollectionItem>(
  props: SearchableListProps<T>,
  query: Accessor<string>,
): {
  collection: Accessor<ListCollection<T>>;
  matches: Accessor<T[]>;
  toText: (item: T) => string;
  toValue: (item: T) => string;
} => {
  const toText = (item: T): string =>
    props.itemToString?.(item) ?? String(item);
  const toValue = (item: T): string =>
    props.itemToValue?.(item) ?? toText(item);
  const matches = createMemo((): T[] => {
    const needle = query().trim().toLowerCase();
    return needle === ""
      ? [...props.items]
      : props.items.filter((item) =>
          toText(item).toLowerCase().includes(needle),
        );
  });
  const collection = createMemo((): ListCollection<T> =>
    createListCollection<T>({
      isItemDisabled: (item) => props.isItemDisabled?.(item) ?? false,
      itemToString: toText,
      itemToValue: toValue,
      items: matches(),
    }),
  );
  return { collection, matches, toText, toValue };
};

/**
 * An always-open combobox: a search bar above a virtualized list of options
 * that it filters. Arrow keys move through every match, rendered or not.
 *
 * @param props - The options, how to read them, and the selection.
 * @returns The list.
 */
const SearchableList = <T extends CollectionItem>(
  props: SearchableListProps<T>,
): JSX.Element => {
  const [query, setQuery] = createSignal("");
  const { collection, matches, toText, toValue } = createMatches(props, query);
  const rowHeight = (): number => props.itemHeight ?? DEFAULT_ITEM_HEIGHT;
  const { setScrollElement, virtualizer } = createRowVirtualizer(
    () => matches().length,
    rowHeight,
  );
  const scrollToValue = (value: string): void => {
    scrollToRow(
      virtualizer,
      matches().findIndex((item) => toValue(item) === value),
    );
  };
  return (
    <Combobox<T>
      class={cn("w-full", props.class)}
      collection={collection()}
      data-slot="searchable-list"
      defaultValue={props.defaultValue}
      disabled={props.disabled}
      highlightedValue={toZagHighlight(props.highlightedValue)}
      inline
      inputBehavior="autohighlight"
      // Left alone, the machine starts the search on an initial selection.
      inputValue={query()}
      multiple={props.multiple}
      name={props.name}
      onHighlightChange={props.onHighlightChange}
      onInputValueChange={(details) => {
        setQuery(details.inputValue);
      }}
      onSelect={(details) => {
        props.onSelect?.({
          ...details,
          item: matches().find((item) => toValue(item) === details.itemValue),
        });
      }}
      onValueChange={props.onValueChange}
      scrollToIndexFn={(details) => {
        virtualizer.scrollToIndex(details.index, { align: "auto" });
      }}
      // Keep the search text after a pick, so the filtered list stays put.
      selectionBehavior="preserve"
      value={props.value}
    >
      <Show when={props.label}>
        <ComboboxLabel class="mb-1.5 block">{props.label}</ComboboxLabel>
      </Show>
      <CursorSync
        follow={props.selectionFollowsCursor ?? false}
        scrollToValue={scrollToValue}
      >
        <div class="bg-popover text-popover-foreground ring-foreground/10 overflow-hidden rounded-lg shadow-xs ring-1">
          <SearchBar placeholder={props.placeholder ?? "Search..."} />
          <ComboboxContentElement
            class="group/combobox-content outline-hidden"
            slot="searchable-list-content"
          >
            <ComboboxEmpty>{props.emptyText}</ComboboxEmpty>
            <SearchableListList>
              <VirtualRows
                listHeight={props.listHeight ?? DEFAULT_LIST_HEIGHT}
                matches={matches()}
                renderItem={(item) => props.children?.(item) ?? toText(item)}
                rowHeight={rowHeight()}
                setScrollElement={setScrollElement}
                showIndicator={!(props.selectionFollowsCursor ?? false)}
                toValue={toValue}
                virtualizer={virtualizer}
              />
            </SearchableListList>
          </ComboboxContentElement>
        </div>
      </CursorSync>
    </Combobox>
  );
};

export { SearchableList };
export type { SearchableListProps, SearchableListSelectDetails };

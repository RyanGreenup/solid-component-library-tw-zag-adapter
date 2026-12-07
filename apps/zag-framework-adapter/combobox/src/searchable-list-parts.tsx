/**
 * The pieces of `SearchableList`: its search bar, its listbox, the virtual
 * rows inside it, and the effect that follows the cursor.
 */
import type { Virtualizer } from "@ryangreenup/tanstack-solid/virtual";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import SearchIcon from "@lucide/solid/icons/search";
import { createVirtualizer } from "@ryangreenup/tanstack-solid/virtual";
import { InputGroupAddon } from "@ryangreenup/zag-framework-adapter-input-group";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { For, Show, createEffect, createSignal, untrack } from "solid-js";

import { ComboboxItem, ComboboxItemText } from "./combobox-items.jsx";
import { useComboboxContext, useComboboxRoot } from "./combobox-root.jsx";
import { ComboboxInput } from "./combobox.jsx";

const OVERSCAN = 8;

type RowVirtualizer = Virtualizer<HTMLDivElement, Element>;

/**
 * A list virtualizer that follows the row count and height.
 *
 * @param count - How many rows there are.
 * @param rowHeight - The height of each row.
 * @returns The virtualizer, and the ref callback of its scroll element.
 */
const createRowVirtualizer = (
  count: Accessor<number>,
  rowHeight: Accessor<number>,
): {
  setScrollElement: (element: HTMLDivElement) => void;
  virtualizer: RowVirtualizer;
} => {
  const [scrollElement, setScrollElement] = createSignal<HTMLDivElement>();
  const virtualizer = createVirtualizer<HTMLDivElement, Element>({
    get count() {
      return count();
    },
    // A new function when the height changes, so the options effect re-runs.
    get estimateSize() {
      const height = rowHeight();
      return (): number => height;
    },
    // oxlint-disable-next-line unicorn/no-null -- the virtualizer API takes null for "no element yet"
    getScrollElement: () => scrollElement() ?? null,
    overscan: OVERSCAN,
  });
  // Rows are not measured, so a new height throws away the cached sizes.
  createEffect(rowHeight, () => {
    virtualizer.measure();
  });
  return {
    setScrollElement: (element) => {
      setScrollElement(() => element);
    },
    virtualizer,
  };
};

/**
 * Scroll a row into view unless it is already all on screen, so a hovered
 * row never moves.
 *
 * @param virtualizer - The list's virtualizer.
 * @param index - The row, or -1 for none.
 */
const scrollToRow = (virtualizer: RowVirtualizer, index: number): void => {
  if (index === -1) {
    return;
  }
  const top = virtualizer.scrollOffset ?? 0;
  const bottom = top + (virtualizer.scrollRect?.height ?? 0);
  const onScreen = virtualizer
    .getVirtualItems()
    .some(
      (row) => row.index === index && row.start >= top && row.end <= bottom,
    );
  if (!onScreen) {
    virtualizer.scrollToIndex(index, { align: "auto" });
  }
};

/**
 * The search input above the list, with a search icon and clear button.
 *
 * @param props - The placeholder.
 * @returns The search bar.
 */
const SearchBar = (props: { placeholder: string }): JSX.Element => (
  <ComboboxInput
    class="rounded-none border-0 border-b shadow-none focus-within:ring-0"
    placeholder={props.placeholder}
    showClear
    showTrigger={false}
  >
    <InputGroupAddon align="inline-start">
      <SearchIcon aria-hidden="true" />
    </InputGroupAddon>
  </ComboboxInput>
);

interface VirtualRowsProps<T> {
  listHeight: number;
  matches: readonly T[];
  renderItem: (item: T) => JSX.Element;
  rowHeight: number;
  setScrollElement: (element: HTMLDivElement) => void;
  showIndicator: boolean;
  toValue: (item: T) => string;
  virtualizer: RowVirtualizer;
}

/**
 * The scroll area, with only the option rows near the viewport mounted.
 *
 * @param props - The virtualizer, the matches and how to draw a row.
 * @returns The scroll area.
 */
const VirtualRows = <T,>(props: VirtualRowsProps<T>): JSX.Element => {
  /*
   * The virtualizer keeps a row's key when the option at its index changes,
   * and so does not tell Solid. Keying on the value as well remounts a row
   * that now shows another option.
   */
  const rowKey = (index: number): string => {
    const item = props.matches[index];
    return item === undefined
      ? String(index)
      : `${String(index)}:${props.toValue(item)}`;
  };
  return (
    // The layout the rows depend on is inline, so it holds without the
    // stylesheet; the classes only style.
    <div
      class="overscroll-contain group-data-empty/combobox-content:hidden"
      ref={props.setScrollElement}
      role="presentation"
      style={{
        height: `${String(props.listHeight)}px`,
        "overflow-y": "auto",
      }}
    >
      <div
        role="presentation"
        style={{
          height: `${String(props.virtualizer.getTotalSize())}px`,
          position: "relative",
          width: "100%",
        }}
      >
        <For
          each={props.virtualizer.getVirtualItems()}
          keyed={(row) => rowKey(row.index)}
        >
          {(row) => (
            <div
              class="px-1"
              role="presentation"
              style={{
                "inset-inline-start": 0,
                position: "absolute",
                top: 0,
                transform: `translateY(${String(row().start)}px)`,
                width: "100%",
              }}
            >
              <Show when={props.matches[row().index]}>
                {(option) => (
                  <ComboboxItem
                    item={option()}
                    showIndicator={props.showIndicator}
                    style={{ height: `${String(props.rowHeight)}px` }}
                  >
                    <ComboboxItemText class="truncate">
                      {props.renderItem(option())}
                    </ComboboxItemText>
                  </ComboboxItem>
                )}
              </Show>
            </div>
          )}
        </For>
      </div>
    </div>
  );
};

/**
 * The listbox, unstyled: the virtual rows set its height.
 *
 * @param props - The rows.
 * @returns The listbox.
 */
const SearchableListList = (props: { children: JSX.Element }): JSX.Element => {
  const { api } = useComboboxRoot();
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "searchable-list-list" },
        api.getListProps(),
      )}
    >
      {props.children}
    </div>
  );
};

/**
 * Follows the combobox cursor from inside the root: scrolls to it, and in
 * follow mode selects the option under it.
 *
 * @param props - Whether selection follows the cursor, how to scroll to an
 *   option, and the content.
 * @returns The content.
 */
const CursorSync = (props: {
  children: JSX.Element;
  follow: boolean;
  scrollToValue: (value: string) => void;
}): JSX.Element => {
  const api = useComboboxContext();
  createEffect(
    () => ({ follow: props.follow, value: api().highlightedValue }),
    (cursor) => {
      const { value } = cursor;
      if (value === null) {
        return;
      }
      untrack(() => {
        props.scrollToValue(value);
      });
      // Selecting sends the machine an event, which is not for an effect.
      queueMicrotask(() => {
        if (cursor.follow && !api().value.includes(value)) {
          api().setValue([value]);
        }
      });
    },
  );
  return <>{props.children}</>;
};

export {
  CursorSync,
  SearchBar,
  SearchableListList,
  VirtualRows,
  createRowVirtualizer,
  scrollToRow,
};
export type { RowVirtualizer, VirtualRowsProps };

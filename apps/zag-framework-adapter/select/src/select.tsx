/**
 * A select, as parts: the root, the trigger and what it shows. Opening,
 * highlighting, typeahead, single and multiple selection, clearing and the
 * native form value are `@zag-js/select`, so this file is the machine behind
 * `createZag`, a context that hands it to the parts, and the markup. The parts
 * and their classes follow nov-14's `ui-select`, which ran the same machine
 * through Ark UI. The list parts are in `select-content.tsx`.
 */
import type { Presence } from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";
import type {
  Api,
  CollectionItem,
  CollectionOptions,
  Props,
} from "@zag-js/select";

import ChevronsUpDownIcon from "@lucide/solid/icons/chevrons-up-down";
import XIcon from "@lucide/solid/icons/x";
import {
  createPresence,
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { collection, connect, machine } from "@zag-js/select";
import { cn } from "cn";
import { For, Show, createContext, omit, useContext } from "solid-js";

/** The items a select offers, from `createListCollection`. */
type ListCollection<T extends CollectionItem = CollectionItem> =
  Props<T>["collection"];

/**
 * Build the collection a `Select` offers. Items are strings, or objects with
 * `label` and `value` (and `disabled`); `itemToString`, `itemToValue` and
 * `isItemDisabled` read other shapes.
 *
 * @param options - The items, and how to read them.
 * @returns The collection.
 */
const createListCollection = <T extends CollectionItem>(
  options: CollectionOptions<T>,
): ListCollection<T> => collection(options);

/** The machine's props, the presence options, and the parts. */
interface SelectProps<T extends CollectionItem = CollectionItem> extends Omit<
  Partial<Props<T>>,
  "collection" | "id"
> {
  children?: JSX.Element;
  class?: string | undefined;
  /** The items, from `createListCollection`. */
  collection: ListCollection<T>;
  id?: string | undefined;
  /** Do not mount the list until it first opens. Defaults to true. */
  lazyMount?: boolean | undefined;
  /** Unmount the list once it has closed. Defaults to true. */
  unmountOnExit?: boolean | undefined;
}

/** A running select: what the parts read. */
interface SelectContextValue {
  api: Api;
  /** The collection as passed, not as copied into the API store. */
  collection: () => ListCollection;
  presence: Presence;
}

const SelectStateContext = createContext<SelectContextValue>();

/**
 * The select the calling part belongs to.
 *
 * @returns The context. Throws outside a `Select`.
 */
const useSelectState = (): SelectContextValue => useContext(SelectStateContext);

/**
 * The running select the calling part belongs to. Use it to build a part of
 * your own from `getItemProps()` and the rest, or to read `value`,
 * `selectedItems` and `open`.
 *
 * @returns The machine's API. Throws outside a `Select`.
 */
const useSelect = (): Api => useSelectState().api;

/**
 * Hands the running select to a function child, for markup that depends on
 * its state.
 *
 * @param props - A function of the machine's API.
 * @returns What the function returns.
 */
const SelectContext = (props: {
  children: (api: Api) => JSX.Element;
}): JSX.Element => {
  const api = useSelect();
  return <>{props.children(api)}</>;
};

/**
 * The root of a select. It holds the value, and submits it under `name`
 * through a hidden native select. Values are arrays, even with one item.
 *
 * @param props - The machine's props, `collection`, `class`, the presence
 *   options and the parts.
 * @returns The root.
 */
const Select = <T extends CollectionItem = CollectionItem>(
  props: SelectProps<T>,
): JSX.Element => {
  const machineProps = omit(
    props,
    "children",
    "class",
    "lazyMount",
    "unmountOnExit",
  );
  const api = createZag(machine, connect, () => ({ ...machineProps }));
  // The list is in the DOM only while it shows or animates out.
  const presence = createPresence(() => ({
    lazyMount: props.lazyMount ?? true,
    present: api.open,
    unmountOnExit: props.unmountOnExit ?? true,
  }));
  return (
    <SelectStateContext
      value={{ api, collection: () => props.collection, presence }}
    >
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "select" },
          api.getRootProps(),
        )}
        class={props.class}
      >
        {props.children}
        {/* Hidden from assistive technology: the trigger is the control. */}
        <select {...api.getHiddenSelectProps()}>
          <Show when={api.value.length === 0}>
            {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the empty choice of a hidden select, which nothing reads aloud */}
            <option value="" />
          </Show>
          <For each={props.collection.items}>
            {(item) => (
              <option
                disabled={props.collection.getItemDisabled(item)}
                value={props.collection.getItemValue(item) ?? ""}
              >
                {props.collection.stringifyItem(item)}
              </option>
            )}
          </For>
        </select>
      </div>
    </SelectStateContext>
  );
};

/**
 * The select's visible label. It names the trigger and the list.
 *
 * @param props - Label props; `class` is added to the label's own.
 * @returns The label.
 */
const SelectLabel = (props: ComponentProps<"label">): JSX.Element => {
  const api = useSelect();
  const rest = omit(props, "class", "children");
  return (
    <label
      {...mergePartProps<ComponentProps<"label">>(
        { "data-slot": "select-label" },
        rest,
        api.getLabelProps(),
      )}
      class={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none data-disabled:pointer-events-none data-disabled:opacity-50",
        props.class,
      )}
    >
      {props.children}
    </label>
  );
};

/**
 * A button that clears the selection. The machine hides it while nothing is
 * selected.
 *
 * @param props - Button props; `class` is added to the button's own.
 * @returns The button.
 */
const SelectClearTrigger = (props: ComponentProps<"button">): JSX.Element => {
  const api = useSelect();
  const rest = omit(props, "class", "children");
  return (
    <button
      {...mergePartProps<ComponentProps<"button">>(
        { "data-slot": "select-clear-trigger" },
        rest,
        api.getClearTriggerProps(),
      )}
      // After the spread: the machine names the button too, and this name,
      // or the caller's, is the one to keep.
      aria-label={props["aria-label"] ?? "Clear selected value(s)"}
      class={cn(
        "[&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground transition-opacity opacity-64 outline-none focus-visible:opacity-100 hover:opacity-100 motion-reduce:transition-none!",
        props.class,
      )}
    >
      {props.children}
    </button>
  );
};

interface SelectTriggerProps extends ComponentProps<"button"> {
  /** Show a clear button beside the trigger. Defaults to false. */
  showClear?: boolean | undefined;
  /** The trigger's height. `default` is another name for `md`. */
  size?: "sm" | "md" | "default" | undefined;
}

/**
 * The button that opens the list and shows the selection, in its control
 * row. Give it a name: `aria-label`, or a `SelectLabel`.
 *
 * @param props - Button props, `showClear` and `size`; `class` is added to
 *   the trigger's own.
 * @returns The control row.
 */
const SelectTrigger = (props: SelectTriggerProps): JSX.Element => {
  const api = useSelect();
  const rest = omit(props, "showClear", "size", "class", "children");
  const labelledBy = (): string | undefined => {
    const value: unknown = api.getTriggerProps()["aria-labelledby"];
    return typeof value === "string" ? value : undefined;
  };
  const size = (): "default" | "sm" => (props.size === "sm" ? "sm" : "default");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "select-control" },
        api.getControlProps(),
      )}
      class={cn(
        "w-full",
        (props.showClear ?? false) && "flex items-center gap-1",
      )}
    >
      <button
        {...mergePartProps<ComponentProps<"button">>(
          { "data-slot": "select-trigger" },
          rest,
          api.getTriggerProps(),
        )}
        // A name given here wins over the machine's pointer to a label that
        // may not exist.
        aria-labelledby={
          props["aria-labelledby"] ??
          (props["aria-label"] === undefined ? labelledBy() : undefined)
        }
        class={cn(
          "border-input data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50",
          "gap-1.5 rounded-lg border bg-transparent py-2 pe-2 ps-2.5 text-sm transition-colors select-none focus-visible:ring-3 aria-invalid:ring-3 data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)]",
          "*:data-[slot=select-value]:gap-1.5 [&_svg:not([class*='size-'])]:size-4 flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
          props.class,
        )}
        // The theme's hook; the machine's own is data-placeholder-shown.
        data-placeholder={api.hasSelectedItems ? undefined : ""}
        data-size={size()}
      >
        {props.children}
        <div class="ms-auto flex items-center gap-1 rtl:me-auto">
          <span
            {...mergePartProps<ComponentProps<"span">>(
              { "data-slot": "select-indicator" },
              api.getIndicatorProps(),
            )}
          >
            <ChevronsUpDownIcon
              aria-hidden="true"
              class="text-muted-foreground size-4 pointer-events-none"
            />
          </span>
        </div>
      </button>
      {/* A sibling, not a child: a button may not hold another button. */}
      <Show when={props.showClear ?? false}>
        <SelectClearTrigger>
          <XIcon aria-hidden="true" />
        </SelectClearTrigger>
      </Show>
    </div>
  );
};

interface SelectValueProps extends ComponentProps<"span"> {
  /** Shown while nothing is selected. */
  placeholder?: string | undefined;
}

/**
 * The selection as text, inside the trigger: the children if given, else the
 * selected items' labels, else the placeholder.
 *
 * @param props - Span props and `placeholder`; `class` is added to the span's
 *   own.
 * @returns The text.
 */
const SelectValue = (props: SelectValueProps): JSX.Element => {
  const api = useSelect();
  const rest = omit(props, "class", "children", "placeholder");
  const text = (): JSX.Element =>
    props.children ??
    (api.valueAsString === "" ? props.placeholder : api.valueAsString);
  return (
    <span
      {...mergePartProps<ComponentProps<"span">>(
        { "data-slot": "select-value" },
        rest,
        api.getValueTextProps(),
      )}
      class={cn("flex flex-1 text-start", props.class)}
    >
      {text()}
    </span>
  );
};

export {
  Select,
  SelectClearTrigger,
  SelectContext,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  createListCollection,
  useSelect,
  useSelectState,
};
export type {
  ListCollection,
  SelectContextValue,
  SelectProps,
  SelectTriggerProps,
  SelectValueProps,
};

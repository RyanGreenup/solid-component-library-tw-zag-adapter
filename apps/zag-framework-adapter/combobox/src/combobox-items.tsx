/**
 * What goes in the combobox popup: the list, its options, groups, the empty
 * message and separators.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { ItemState } from "@zag-js/combobox";
import type { Accessor } from "solid-js";
import type { VariantProps } from "tailwind-variants";

import CheckIcon from "@lucide/solid/icons/check";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { Separator } from "@ryangreenup/zag-framework-adapter-separator";
import { cn } from "cn";
import {
  Show,
  createContext,
  createUniqueId,
  omit,
  useContext,
} from "solid-js";
import { tv } from "tailwind-variants";

import { useComboboxRoot } from "./combobox-root.jsx";

/** The props that name an option to the machine. */
interface ComboboxItemBaseProps {
  /** The option, as it is in the collection. */
  item: unknown;
  /**
   * Keep the highlight on the option when the pointer leaves it.
   *
   * @default true
   */
  persistFocus?: boolean | undefined;
}

/** The option the calling part belongs to. */
const ItemContext = createContext<Accessor<ComboboxItemBaseProps>>();

/** The id of the group the calling label belongs to. */
const GroupContext = createContext<string>();

/**
 * The state of the option the calling component is inside: its value and
 * whether it is selected, highlighted or disabled.
 *
 * @returns An accessor of the option's state. Throws outside a `ComboboxItem`.
 */
const useComboboxItemContext = (): Accessor<ItemState> => {
  const { api } = useComboboxRoot();
  const item = useContext(ItemContext);
  return () => api.getItemState(item());
};

/**
 * Hands the option's state to a render function, as Ark UI's
 * `Combobox.ItemContext` does.
 *
 * @param props - The render function.
 * @returns What it renders.
 */
const ComboboxItemContext = (props: {
  children: (state: Accessor<ItemState>) => JSX.Element;
}): JSX.Element => {
  const state = useComboboxItemContext();
  return <>{props.children(state)}</>;
};

/**
 * Names an option group. `ComboboxGroup` renders one from its `heading`.
 *
 * @param props - Div props; `class` is added to the label's own.
 * @returns The label.
 */
const ComboboxGroupLabel = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const group = useContext(GroupContext);
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "combobox-group-label" },
        rest,
        api.getItemGroupLabelProps({ htmlFor: group }),
      )}
      class={cn("text-muted-foreground px-2 py-1.5 text-xs", props.class)}
    >
      {props.children}
    </div>
  );
};

interface ComboboxGroupProps extends ComponentProps<"div"> {
  /** The heading of the group. */
  heading?: JSX.Element;
}

/**
 * A related set of options, under an optional heading.
 *
 * @param props - Div props, and `heading`.
 * @returns The group.
 */
const ComboboxGroup = (props: ComboboxGroupProps): JSX.Element => {
  const { api } = useComboboxRoot();
  const id = createUniqueId();
  const rest = omit(props, "heading", "children");
  return (
    <GroupContext value={id}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "combobox-group" },
          rest,
          api.getItemGroupProps({ id }),
        )}
      >
        <Show when={props.heading}>
          <ComboboxGroupLabel>{props.heading}</ComboboxGroupLabel>
        </Show>
        {props.children}
      </div>
    </GroupContext>
  );
};

const comboboxItemVariants = tv({
  base: [
    "data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground gap-2 rounded-md py-1 pe-8 ps-1.5 text-sm [&_svg:not([class*='size-'])]:size-4 relative flex w-full cursor-default select-none items-center outline-hidden data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  defaultVariants: {
    showIndicator: true,
  },
  variants: {
    /**
     * Shows the selected item's check at the row's end, with room kept for it.
     */
    showIndicator: {
      false: "pe-2",
      true: "pe-8",
    },
  },
});

interface ComboboxItemProps
  extends
    ComboboxItemBaseProps,
    ComponentProps<"div">,
    VariantProps<typeof comboboxItemVariants> {}

/**
 * Shows a check while the option is selected.
 *
 * @param props - Div props; `class` is added to the check's own.
 * @returns The indicator.
 */
const ComboboxItemIndicator = (props: ComponentProps<"span">): JSX.Element => {
  const { api } = useComboboxRoot();
  const item = useContext(ItemContext);
  const rest = omit(props, "children");
  return (
    <span
      {...mergePartProps<ComponentProps<"span">>(
        { "data-slot": "combobox-item-indicator" },
        rest,
        api.getItemIndicatorProps(item()),
      )}
    >
      {props.children}
    </span>
  );
};

/**
 * One option. Shows the selected check at its end unless `showIndicator` is
 * false.
 *
 * @param props - Div props, the option's `item`, `persistFocus` and
 *   `showIndicator`; `class` is added to the option's own.
 * @returns The option.
 */
const ComboboxItem = (props: ComboboxItemProps): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(
    props,
    "item",
    "persistFocus",
    "showIndicator",
    "class",
    "children",
  );
  const itemProps = (): ComboboxItemBaseProps => ({
    item: props.item,
    persistFocus: props.persistFocus ?? true,
  });
  return (
    <ItemContext value={itemProps}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "combobox-item" },
          rest,
          api.getItemProps(itemProps()),
        )}
        class={cn(
          comboboxItemVariants({ showIndicator: props.showIndicator ?? true }),
          props.class,
        )}
      >
        {props.children}
        <Show when={props.showIndicator ?? true}>
          <span class="pointer-events-none absolute end-2 flex size-4 items-center justify-center">
            <ComboboxItemIndicator>
              <CheckIcon
                aria-hidden="true"
                class="cn-combobox-item-indicator-icon pointer-events-none"
              />
            </ComboboxItemIndicator>
          </span>
        </Show>
      </div>
    </ItemContext>
  );
};

/**
 * The text of an option.
 *
 * @param props - Span props.
 * @returns The text.
 */
const ComboboxItemText = (props: ComponentProps<"span">): JSX.Element => {
  const { api } = useComboboxRoot();
  const item = useContext(ItemContext);
  const rest = omit(props, "children");
  return (
    <span
      {...mergePartProps<ComponentProps<"span">>(
        { "data-slot": "combobox-item-text" },
        rest,
        api.getItemTextProps(item()),
      )}
    >
      {props.children}
    </span>
  );
};

/**
 * The message shown while no option matches. It is in the DOM only while the
 * collection is empty.
 *
 * @param props - Div props; children replace "No results found.".
 * @returns The message.
 */
const ComboboxEmpty = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <Show when={api.collection.size === 0}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "combobox-empty" },
          rest,
          api.getEmptyProps(),
        )}
        class={cn(
          "text-muted-foreground hidden w-full justify-center py-2 text-center text-sm group-data-empty/combobox-content:flex",
          props.class,
        )}
      >
        {props.children ?? "No results found."}
      </div>
    </Show>
  );
};

/**
 * The listbox: the scroll container of the options.
 *
 * @param props - Div props; `class` is added to the list's own.
 * @returns The list.
 */
const ComboboxList = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "combobox-list" },
        rest,
        api.getListProps(),
      )}
      class={cn(
        "no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1 p-1 data-empty:p-0 overflow-y-auto overscroll-contain",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

/**
 * A line between option groups.
 *
 * @param props - Separator props; `class` is added to the line's own.
 * @returns The separator.
 */
const ComboboxSeparator = (
  props: ComponentProps<typeof Separator>,
): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <Separator
      class={cn("bg-border -mx-1 my-1 h-px", props.class)}
      data-slot="combobox-separator"
      {...rest}
    />
  );
};

export {
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxItem,
  ComboboxItemContext,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxList,
  ComboboxSeparator,
  comboboxItemVariants,
  useComboboxItemContext,
};
export type { ComboboxGroupProps, ComboboxItemBaseProps, ComboboxItemProps };

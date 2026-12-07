/**
 * The select's list parts: the floating box, groups, items, the separator and
 * the empty state. Each reads the running machine from `select.tsx`.
 */
import type { SeparatorProps } from "@ryangreenup/zag-framework-adapter-separator";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { CollectionItem } from "@zag-js/select";

import CheckIcon from "@lucide/solid/icons/check";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { Separator } from "@ryangreenup/zag-framework-adapter-separator";
import { Portal } from "@solidjs/web";
import { cn } from "cn";
import {
  Show,
  createContext,
  createUniqueId,
  omit,
  useContext,
} from "solid-js";

import { useSelect, useSelectState } from "./select.jsx";

/**
 * A line between groups of items.
 *
 * @param props - The separator's props; `class` is added to its own.
 * @returns The separator.
 */
const SelectSeparator = (props: SeparatorProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <Separator
      data-slot="select-separator"
      {...rest}
      class={cn("bg-border -mx-1 my-1 h-px pointer-events-none", props.class)}
    />
  );
};

/**
 * The floating list, with its portal and positioner. It is in the DOM only
 * while the select is open or animating out. Put groups and items inside.
 *
 * @param props - Div props for the box; `class` is added to the box's own.
 * @returns The list, in a portal.
 */
const SelectContent = (props: ComponentProps<"div">): JSX.Element => {
  const select = useSelectState();
  const rest = omit(props, "class", "children");
  return (
    <Show when={select.presence.mounted()}>
      <Portal>
        <div
          {...mergePartProps<ComponentProps<"div">>(
            { "data-slot": "select-positioner" },
            select.api.getPositionerProps(),
          )}
        >
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": "select-content" },
              rest,
              select.api.getContentProps(),
              // Last: they keep the box visible during its exit animation.
              select.presence.props(),
            )}
            class={cn(
              "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95",
              "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
              "ring-foreground/10 min-w-36 rounded-lg shadow-md ring-1 duration-100 data-[side=inline-start]:slide-in-from-end-2 data-[side=inline-end]:slide-in-from-start-2 cn-menu-target cn-menu-translucent",
              "relative isolate z-50 max-h-(--available-height) w-(--reference-width) origin-(--transform-origin) overflow-y-auto overflow-x-hidden data-[align-trigger=true]:animate-none",
              "motion-reduce:animate-none!",
              props.class,
            )}
          >
            {/* The list is the listbox: the content only wraps it. */}
            <div
              {...mergePartProps<ComponentProps<"div">>(
                { "data-slot": "select-list" },
                select.api.getListProps(),
              )}
              class="outline-none"
            >
              {props.children}
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
};

/** The group the calling label belongs to: its id. */
const SelectGroupContext = createContext<string>();

/**
 * A group's heading. Use it inside a `SelectGroup`, or give the group a
 * `heading` instead.
 *
 * @param props - Div props; `class` is added to the label's own.
 * @returns The label.
 */
const SelectGroupLabel = (props: ComponentProps<"div">): JSX.Element => {
  const api = useSelect();
  const groupId = useContext(SelectGroupContext);
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "select-label" },
        rest,
        api.getItemGroupLabelProps({ htmlFor: groupId }),
      )}
      class={cn("text-muted-foreground px-1.5 py-1 text-xs", props.class)}
    >
      {props.children}
    </div>
  );
};

interface SelectGroupProps extends ComponentProps<"div"> {
  /** The group's heading, shown above its items. */
  heading?: JSX.Element;
}

/**
 * A group of items, named by its heading.
 *
 * @param props - Div props and `heading`; `class` is added to the group's
 *   own.
 * @returns The group.
 */
const SelectGroup = (props: SelectGroupProps): JSX.Element => {
  const api = useSelect();
  const id = createUniqueId();
  const rest = omit(props, "heading", "children", "class");
  return (
    <SelectGroupContext value={id}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "select-group" },
          rest,
          api.getItemGroupProps({ id }),
        )}
        class={cn("scroll-my-1 p-1", props.class)}
      >
        <Show when={props.heading}>
          <SelectGroupLabel>{props.heading}</SelectGroupLabel>
        </Show>
        {props.children}
      </div>
    </SelectGroupContext>
  );
};

interface SelectItemProps<
  T extends CollectionItem = CollectionItem,
> extends ComponentProps<"div"> {
  /** The collection item this row selects. */
  item: T;
  /** Keep the highlight when the pointer leaves the row. */
  persistFocus?: boolean | undefined;
}

/**
 * One option, with a check mark while it is selected.
 *
 * @param props - Div props, `item` and `persistFocus`; `class` is added to
 *   the row's own.
 * @returns The option.
 */
const SelectItem = <T extends CollectionItem = CollectionItem>(
  props: SelectItemProps<T>,
): JSX.Element => {
  const api = useSelect();
  const rest = omit(props, "class", "children", "item", "persistFocus");
  const itemProps = (): { item: T; persistFocus?: boolean | undefined } => ({
    item: props.item,
    persistFocus: props.persistFocus,
  });
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "select-item" },
        rest,
        api.getItemProps(itemProps()),
      )}
      class={cn(
        "focus:bg-accent focus:text-accent-foreground hover:bg-accent hover:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        "not-data-[variant=destructive]:focus:**:text-accent-foreground not-data-[variant=destructive]:hover:**:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground",
        "gap-1.5 rounded-md py-1 pe-8 ps-1.5 text-sm [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 relative flex w-full cursor-default select-none items-center outline-hidden data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        props.class,
      )}
    >
      <span
        {...mergePartProps<ComponentProps<"span">>(
          { "data-slot": "select-item-text" },
          api.getItemTextProps(itemProps()),
        )}
        class="flex flex-1 gap-2 shrink-0 whitespace-nowrap"
      >
        {props.children}
      </span>
      <span
        {...mergePartProps<ComponentProps<"span">>(
          { "data-slot": "select-item-indicator" },
          api.getItemIndicatorProps(itemProps()),
        )}
        class="pointer-events-none absolute end-2 flex size-4 items-center justify-center"
      >
        <CheckIcon
          aria-hidden="true"
          class="cn-select-item-indicator-icon pointer-events-none"
        />
      </span>
    </div>
  );
};

/**
 * Shown in place of the items when the collection has none.
 *
 * @param props - Div props; `class` is added to the message's own.
 * @returns The message, or nothing while there are items.
 */
const SelectEmpty = (props: ComponentProps<"div">): JSX.Element => {
  const select = useSelectState();
  const rest = omit(props, "class", "children");
  return (
    <Show when={select.collection().size === 0}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "select-empty" },
          rest,
          select.api.getEmptyProps(),
        )}
        class={cn(
          "px-2 py-1.5 text-center text-muted-foreground text-sm",
          props.class,
        )}
      >
        {props.children}
      </div>
    </Show>
  );
};

export {
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
};
export type { SelectGroupProps, SelectItemProps };

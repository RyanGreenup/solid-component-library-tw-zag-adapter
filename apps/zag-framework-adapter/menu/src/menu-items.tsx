/**
 * The menu's item parts: actions, checkbox and radio items, groups, labels
 * and separators. Each reads the running machine from `menu.tsx`.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { OptionItemProps } from "@zag-js/menu";

import CheckIcon from "@lucide/solid/icons/check";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import {
  Show,
  createContext,
  createUniqueId,
  omit,
  onSettled,
  useContext,
} from "solid-js";

import {
  menuCheckableItemClass,
  menuItemClass,
  menuItemIndicatorClass,
} from "./menu-classes.js";
import { useMenu } from "./menu.jsx";

/** The group the calling label belongs to: its id. Empty outside a group. */
const MenuGroupContext = createContext("");

/**
 * A group's heading. Inside a `MenuGroup` or `MenuRadioGroup` it names the
 * group; give the group a `heading` instead to have one made for you.
 *
 * @param props - Div props; `class` is added to the label's own.
 * @returns The label.
 */
const MenuGroupLabel = (props: ComponentProps<"div">): JSX.Element => {
  const api = useMenu();
  const groupId = useContext(MenuGroupContext);
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "menu-group-label" },
        rest,
        groupId === ""
          ? undefined
          : api.getItemGroupLabelProps({ htmlFor: groupId }),
      )}
      class={cn(
        "text-muted-foreground px-1.5 py-1 text-xs font-medium data-inset:ps-7",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

interface MenuGroupProps extends ComponentProps<"div"> {
  /** The group's heading, shown above its items. */
  heading?: string | undefined;
}

/**
 * A group of items, named by its heading.
 *
 * @param props - Div props and `heading`.
 * @returns The group.
 */
const MenuGroup = (props: MenuGroupProps): JSX.Element => {
  const api = useMenu();
  const id = createUniqueId();
  const rest = omit(props, "heading", "children");
  return (
    <MenuGroupContext value={id}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "menu-group" },
          rest,
          api.getItemGroupProps({ id }),
        )}
      >
        <Show when={props.heading}>
          <MenuGroupLabel>{props.heading}</MenuGroupLabel>
        </Show>
        {props.children}
      </div>
    </MenuGroupContext>
  );
};

/**
 * A line between groups of items.
 *
 * @param props - Div props; `class` is added to the line's own.
 * @returns The separator.
 */
const MenuSeparator = (props: ComponentProps<"div">): JSX.Element => {
  const api = useMenu();
  const rest = omit(props, "class");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "menu-separator" },
        rest,
        api.getSeparatorProps(),
      )}
      class={cn("bg-border -mx-1 my-1 h-px", props.class)}
    />
  );
};

/** What the machine needs to know about any item. */
interface MenuItemBaseProps extends Omit<ComponentProps<"div">, "onSelect"> {
  /** Whether the menu closes when this item is chosen. */
  closeOnSelect?: boolean | undefined;
  /** Whether the item can be chosen. */
  disabled?: boolean | undefined;
  /** The item's value: `onSelect` on `Menu` receives it. */
  value: string;
  /** The text typeahead matches. Defaults to the item's text. */
  valueText?: string | undefined;
}

interface MenuItemProps extends MenuItemBaseProps {
  /** Called when this item is chosen, by pointer or keyboard. */
  onSelect?: (() => void) | undefined;
  /** `destructive` colours the item as a warning. */
  variant?: "default" | "destructive" | undefined;
}

/**
 * Call `onSelect` when the item with this value is chosen.
 *
 * @param value - The item's value.
 * @param onSelect - Reads the caller's handler when the item is chosen.
 */
const useItemSelect = (
  value: () => string,
  onSelect: () => (() => void) | undefined,
): void => {
  const api = useMenu();
  onSettled(() =>
    api.addItemListener({
      id: api.getItemState({ value: value() }).id,
      onSelect: () => {
        onSelect()?.();
      },
    }),
  );
};

/**
 * An item with the given extra classes.
 *
 * @param props - The item's props, and the classes.
 * @returns The item.
 */
const ActionItem = (
  props: MenuItemProps & { extraClass?: string | undefined },
): JSX.Element => {
  const api = useMenu();
  const rest = omit(
    props,
    "class",
    "children",
    "closeOnSelect",
    "disabled",
    "extraClass",
    "onSelect",
    "value",
    "valueText",
    "variant",
  );
  useItemSelect(
    () => props.value,
    () => props.onSelect,
  );
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "menu-item" },
        rest,
        api.getItemProps({
          closeOnSelect: props.closeOnSelect,
          disabled: props.disabled,
          value: props.value,
          valueText: props.valueText,
        }),
      )}
      class={cn(menuItemClass, props.extraClass, props.class)}
      data-variant={props.variant ?? "default"}
    >
      {props.children}
    </div>
  );
};

/**
 * An action.
 *
 * @param props - Div props, the machine's item props, `onSelect` and
 *   `variant`; `class` is added to the item's own.
 * @returns The item.
 */
const MenuItem = (props: MenuItemProps): JSX.Element => (
  <ActionItem {...props} />
);

/**
 * An action laid out as a column, for a title above a line of detail.
 *
 * @param props - As for `MenuItem`.
 * @returns The item.
 */
const MenuQuickItem = (props: MenuItemProps): JSX.Element => (
  <ActionItem {...props} extraClass="flex-col gap-1" />
);

/**
 * A checkbox or radio item, with its check mark.
 *
 * @param props - Div props, the option, the slot and the text's slot.
 * @returns The item.
 */
const OptionItem = (
  props: Omit<ComponentProps<"div">, "onSelect"> & {
    option: OptionItemProps;
    slot: string;
    textSlot?: string | undefined;
  },
): JSX.Element => {
  const api = useMenu();
  const rest = omit(props, "class", "children", "option", "slot", "textSlot");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": props.slot },
        rest,
        api.getOptionItemProps(props.option),
      )}
      class={cn(menuCheckableItemClass, props.class)}
    >
      <span
        {...api.getItemIndicatorProps(props.option)}
        class={menuItemIndicatorClass}
      >
        <CheckIcon aria-hidden="true" />
      </span>
      <span
        {...mergePartProps<ComponentProps<"span">>(
          { "data-slot": props.textSlot },
          api.getItemTextProps(props.option),
        )}
        class="contents"
      >
        {props.children}
      </span>
    </div>
  );
};

interface MenuCheckboxItemProps extends MenuItemBaseProps {
  /** Whether the item is checked. */
  checked: boolean;
  /** Called with the new state when the item is chosen. */
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

/**
 * An item that turns a setting on and off. It is controlled: pass `checked`
 * and update it from `onCheckedChange`.
 *
 * @param props - Div props, `checked`, `onCheckedChange` and the machine's
 *   item props; `class` is added to the item's own.
 * @returns The item.
 */
const MenuCheckboxItem = (props: MenuCheckboxItemProps): JSX.Element => {
  const rest = omit(
    props,
    "checked",
    "closeOnSelect",
    "disabled",
    "onCheckedChange",
    "value",
    "valueText",
  );
  return (
    <OptionItem
      {...rest}
      option={{
        checked: props.checked,
        closeOnSelect: props.closeOnSelect,
        disabled: props.disabled,
        onCheckedChange: props.onCheckedChange,
        type: "checkbox",
        value: props.value,
        valueText: props.valueText,
      }}
      slot="menu-checkbox-item"
    />
  );
};

/** A running radio group: its value and how to change it. */
interface MenuRadioGroupContextValue {
  onValueChange: (details: { value: string }) => void;
  value: () => string | undefined;
}

const MenuRadioGroupContext = createContext<MenuRadioGroupContextValue>();

interface MenuRadioGroupProps extends ComponentProps<"div"> {
  /** The group's heading, shown above its items. */
  heading?: string | undefined;
  /** Called with the chosen item's value. */
  onValueChange?: ((details: { value: string }) => void) | undefined;
  /** The value of the checked item. */
  value?: string | undefined;
}

/**
 * A set of radio items of which one is checked. It is controlled: pass
 * `value` and update it from `onValueChange`.
 *
 * @param props - Div props, `value`, `onValueChange` and `heading`.
 * @returns The group.
 */
const MenuRadioGroup = (props: MenuRadioGroupProps): JSX.Element => {
  const api = useMenu();
  const id = createUniqueId();
  const rest = omit(props, "heading", "children", "onValueChange", "value");
  return (
    <MenuGroupContext value={id}>
      <MenuRadioGroupContext
        value={{
          onValueChange: (details) => {
            props.onValueChange?.(details);
          },
          value: () => props.value,
        }}
      >
        <div
          {...mergePartProps<ComponentProps<"div">>(
            { "data-slot": "menu-radio-group" },
            rest,
            api.getItemGroupProps({ id }),
          )}
        >
          <Show when={props.heading}>
            <MenuGroupLabel>{props.heading}</MenuGroupLabel>
          </Show>
          {props.children}
        </div>
      </MenuRadioGroupContext>
    </MenuGroupContext>
  );
};

/**
 * One choice in a `MenuRadioGroup`, checked when its value is the group's.
 *
 * @param props - Div props and the machine's item props; `class` is added to
 *   the item's own.
 * @returns The item.
 */
const MenuRadioItem = (props: MenuItemBaseProps): JSX.Element => {
  const group = useContext(MenuRadioGroupContext);
  const rest = omit(props, "closeOnSelect", "disabled", "value", "valueText");
  return (
    <OptionItem
      {...rest}
      option={{
        checked: group.value() === props.value,
        closeOnSelect: props.closeOnSelect,
        disabled: props.disabled,
        onCheckedChange: () => {
          group.onValueChange({ value: props.value });
        },
        type: "radio",
        value: props.value,
        valueText: props.valueText,
      }}
      slot="menu-radio-item"
      textSlot="menu-radio-item-text"
    />
  );
};

export {
  MenuCheckboxItem,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuQuickItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
};
export type {
  MenuCheckboxItemProps,
  MenuGroupProps,
  MenuItemBaseProps,
  MenuItemProps,
  MenuRadioGroupProps,
};

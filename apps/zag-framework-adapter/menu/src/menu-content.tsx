/**
 * The menu's floating box and the parts around it: the positioner, the
 * submenu's box and trigger item, the arrow and the shortcut hint.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import ChevronRight from "@lucide/solid/icons/chevron-right";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { cn } from "cn";
import { Show, omit } from "solid-js";

import { menuPopupClass, menuSubPopupClass } from "./menu-classes.js";
import { useMenuState } from "./menu.jsx";

/**
 * The element the machine places, around the box.
 *
 * @param props - Div props; `class` is added to the positioner's own.
 * @returns The positioner.
 */
const MenuPositioner = (props: ComponentProps<"div">): JSX.Element => {
  const menu = useMenuState();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "menu-positioner" },
        rest,
        menu.api.getPositionerProps(),
      )}
      class={cn("outline-none", props.class)}
    >
      {props.children}
    </div>
  );
};

interface MenuPopupProps extends ComponentProps<"div"> {
  /** The box's own classes. */
  popupClass: string;
  /** The positioner's `data-slot`. */
  positionerSlot: string;
  /** The box's `data-slot`. */
  slot: string;
}

/**
 * The box of a menu or a submenu, in its portal and positioner, while it is
 * open or animating out. The items go straight inside the box: the machine
 * finds them there.
 *
 * @param props - Div props, the box's classes and slots.
 * @returns The box, in a portal.
 */
const MenuPopup = (props: MenuPopupProps): JSX.Element => {
  const menu = useMenuState();
  const rest = omit(
    props,
    "class",
    "children",
    "popupClass",
    "positionerSlot",
    "slot",
  );
  return (
    <Show when={menu.presence.mounted()}>
      <Portal>
        <MenuPositioner data-slot={props.positionerSlot}>
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": props.slot },
              rest,
              menu.api.getContentProps(),
              // Last: they keep the box visible during its exit animation.
              menu.presence.props(),
            )}
            class={cn(
              props.popupClass,
              "motion-reduce:animate-none!",
              props.class,
            )}
          >
            {props.children}
          </div>
        </MenuPositioner>
      </Portal>
    </Show>
  );
};

/**
 * The menu's box, with its portal and positioner. It is in the DOM only while
 * the menu is open or animating out.
 *
 * @param props - Div props for the box; `class` is added to the box's own.
 * @returns The box, in a portal.
 */
const MenuContent = (props: ComponentProps<"div">): JSX.Element => (
  <MenuPopup
    {...props}
    popupClass={menuPopupClass}
    positionerSlot="menu-positioner"
    slot="menu-content"
  />
);

/**
 * A submenu's box. It opens beside its trigger, on the inline end side.
 *
 * @param props - Div props for the box; `class` is added to the box's own.
 * @returns The box, in a portal.
 */
const MenuSubContent = (props: ComponentProps<"div">): JSX.Element => (
  <MenuPopup
    {...props}
    popupClass={cn(menuPopupClass, menuSubPopupClass)}
    positionerSlot="menu-sub-positioner"
    slot="menu-sub-content"
  />
);

/**
 * The parent menu's item that opens a submenu, with an arrow pointing to it.
 * Use it inside a `MenuSub`.
 *
 * @param props - Div props; `class` is added to the item's own.
 * @returns The item.
 */
const MenuSubTrigger = (props: ComponentProps<"div">): JSX.Element => {
  const menu = useMenuState();
  const rest = omit(props, "class", "children");
  const itemProps = (): ComponentProps<"div"> =>
    menu.parent === undefined
      ? {}
      : menu.parent.api.getTriggerItemProps(menu.api);
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "menu-sub-trigger" },
        rest,
        itemProps(),
      )}
      class={cn(
        "focus:bg-accent focus:text-accent-foreground hover:bg-accent hover:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground not-data-[variant=destructive]:hover:**:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground gap-1.5 rounded-md px-1.5 py-1 text-sm data-inset:ps-7 [&_svg:not([class*='size-'])]:size-4 flex cursor-pointer select-none items-center outline-hidden [&_svg]:pointer-events-none [&_svg]:shrink-0",
        props.class,
      )}
    >
      {props.children}
      <ChevronRight
        aria-hidden="true"
        class="cn-rtl-flip ms-auto rtl:rotate-180"
      />
    </div>
  );
};

/**
 * A keyboard shortcut shown at the end of an item. It is text only: binding
 * the keys is up to you.
 *
 * @param props - Span props; `class` is added to the span's own.
 * @returns The shortcut.
 */
const MenuShortcut = (props: ComponentProps<"span">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <span
      data-slot="menu-shortcut"
      {...rest}
      class={cn(
        "text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground group-hover/dropdown-menu-item:text-accent-foreground group-data-highlighted/dropdown-menu-item:text-accent-foreground ms-auto text-xs tracking-widest",
        props.class,
      )}
    >
      {props.children}
    </span>
  );
};

/**
 * The arrow that points from the box to its trigger. Put it first inside
 * `MenuContent`. The machine places it.
 *
 * @param props - Div props; `style` is merged with the arrow's own.
 * @returns The arrow.
 */
const MenuArrow = (props: ComponentProps<"div">): JSX.Element => {
  const menu = useMenuState();
  const rest = omit(props, "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        {
          "data-slot": "menu-arrow",
          style: {
            "--arrow-background": "var(--popover)",
            "--arrow-size": "calc(1.5 * var(--spacing))",
          },
        },
        rest,
        menu.api.getArrowProps(),
      )}
    >
      <div {...menu.api.getArrowTipProps()} class="border-s border-t" />
    </div>
  );
};

export {
  MenuArrow,
  MenuContent,
  MenuPositioner,
  MenuShortcut,
  MenuSubContent,
  MenuSubTrigger,
};

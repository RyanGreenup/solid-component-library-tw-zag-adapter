/**
 * The sidebar's navigation: a list of buttons. A button with a `tooltip`
 * shows it while the sidebar is a rail of icons, where its label is hidden.
 */
import type { RenderOrChildren } from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ryangreenup/zag-framework-adapter-tooltip";
import { cn } from "cn";
import { Show, omit, useContext } from "solid-js";
import { tv } from "tailwind-variants";

import { SidebarPlacementContext, useSidebar } from "./context.js";

/**
 * The list of the sidebar's buttons.
 *
 * @param props - List props; `class` is added to the menu's own.
 * @returns The list.
 */
const SidebarMenu = (props: ComponentProps<"ul">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <ul
      data-sidebar="menu"
      data-slot="sidebar-menu"
      {...rest}
      class={cn("flex w-full min-w-0 flex-col gap-0.5", props.class)}
    >
      {props.children}
    </ul>
  );
};

/**
 * One row of a `SidebarMenu`, around a `SidebarMenuButton`.
 *
 * @param props - List item props; `class` is added to the item's own.
 * @returns The list item.
 */
const SidebarMenuItem = (props: ComponentProps<"li">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <li
      data-sidebar="menu-item"
      data-slot="sidebar-menu-item"
      {...rest}
      class={cn("group/menu-item relative", props.class)}
    >
      {props.children}
    </li>
  );
};

const sidebarMenuButtonVariants = tv({
  base: [
    "peer/menu-button group/menu-button flex w-full min-w-0 items-center gap-2 overflow-hidden rounded-md p-2 px-2",
    "text-start text-sm font-normal text-sidebar-foreground",
    "outline-none ring-sidebar-ring focus-visible:ring-2",
    "transition-[box-shadow,width,height,padding] motion-reduce:transition-none!",
    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
    "active:bg-sidebar-accent active:text-sidebar-accent-foreground",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground",
    "[&>span:last-child]:min-w-0 [&>span:last-child]:truncate",
    "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-sidebar-foreground/55",
    "hover:[&_svg]:text-sidebar-accent-foreground",
    "data-[active=true]:[&_svg]:text-sidebar-accent-foreground",
    // As a rail of icons: a square around the first child, the rest read
    // only by assistive technology.
    "in-data-[collapsible=icon]:size-8! in-data-[collapsible=icon]:overflow-hidden in-data-[collapsible=icon]:p-2! in-data-[collapsible=icon]:[&>:not(:first-child)]:sr-only",
  ],
  defaultVariants: { size: "md", variant: "default" },
  variants: {
    size: {
      lg: "h-12 text-sm in-data-[collapsible=icon]:p-0!",
      md: "h-8 text-sm",
      sm: "h-7 text-xs",
    },
    variant: {
      default: "",
      outline:
        "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
    },
  },
});

/** What a `render` function receives: the button's props, less its children. */
type SidebarMenuButtonPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * Button props, the options below, and `render`: another element, such as a
 * link, to draw in place of the part's own `<button>`. Spread the props it is
 * given onto that element, which supplies its own children: the button takes
 * `render` or children, never both.
 */
type SidebarMenuButtonProps = Omit<ComponentProps<"button">, "children"> &
  RenderOrChildren<SidebarMenuButtonPartProps> &
  SidebarMenuButtonOptions;

interface SidebarMenuButtonOptions {
  /** Mark the button as the current page. */
  isActive?: boolean | undefined;
  /** Defaults to `md`. */
  size?: "lg" | "md" | "sm" | undefined;
  /** The label to show beside the button while the sidebar is collapsed. */
  tooltip?: string | undefined;
  /** Defaults to `default`. */
  variant?: "default" | "outline" | undefined;
}

/**
 * One entry of the navigation. Put an icon first and the label in a `<span>`
 * after it: collapsed to icons, only the first child shows.
 *
 * @param props - Button props, and the options above.
 * @returns The button, with its tooltip when it has one.
 */
const SidebarMenuButton = (props: SidebarMenuButtonProps): JSX.Element => {
  const sidebar = useSidebar();
  const placement = useContext(SidebarPlacementContext);
  const rest = omit(
    props,
    "tooltip",
    "isActive",
    "size",
    "variant",
    "class",
    "render",
  );
  const own = (): SidebarMenuButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      { "data-sidebar": "menu-button", "data-slot": "sidebar-menu-button" },
      rest,
      {
        class: cn(
          sidebarMenuButtonVariants({
            size: props.size ?? "md",
            variant: props.variant ?? "default",
          }),
          props.class,
        ),
        "data-active": props.isActive === true ? "true" : "false",
        "data-size": props.size ?? "md",
      },
    );
  const element = (part: () => SidebarMenuButtonPartProps): JSX.Element => (
    <Show
      fallback={
        <button type="button" {...part()}>
          {props.children}
        </button>
      }
      when={props.render}
    >
      {props.render?.(part)}
    </Show>
  );
  // The side that faces away from the sidebar's edge.
  const away = (): "left" | "right" =>
    (placement === "left") === (sidebar.dir === "ltr") ? "right" : "left";
  return (
    <Show
      fallback={element(own)}
      when={props.tooltip !== undefined && props.tooltip !== ""}
    >
      <Tooltip
        // Expanded, or as a sheet, the label is on show already.
        disabled={sidebar.state !== "collapsed" || sidebar.isMobile}
        ids={typeof props.id === "string" ? { trigger: props.id } : {}}
        positioning={{ placement: away() }}
      >
        <TooltipTrigger {...own()} render={element} />
        <TooltipContent>{props.tooltip}</TooltipContent>
      </Tooltip>
    </Show>
  );
};

export { SidebarMenu, SidebarMenuButton, SidebarMenuItem };
export type { SidebarMenuButtonPartProps, SidebarMenuButtonProps };

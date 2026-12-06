/** A titled section of the sidebar's content. */
import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

/**
 * One section of the sidebar: a `SidebarGroupLabel` over a
 * `SidebarGroupContent`.
 *
 * @param props - Div props; `class` is added to the group's own.
 * @returns The group.
 */
const SidebarGroup = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-sidebar="group"
      data-slot="sidebar-group"
      {...rest}
      class={cn("relative flex w-full min-w-0 flex-col p-2", props.class)}
    >
      {props.children}
    </div>
  );
};

/**
 * The group's title. It folds away when the sidebar is a rail of icons.
 *
 * @param props - Div props; `class` is added to the label's own.
 * @returns The label.
 */
const SidebarGroupLabel = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-sidebar="group-label"
      data-slot="sidebar-group-label"
      {...rest}
      class={cn(
        "flex h-8 w-full shrink-0 items-center gap-2 rounded-md px-2 text-xs font-medium text-sidebar-foreground/70",
        "outline-hidden ring-sidebar-ring focus-visible:ring-2",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        "transition-[margin,opacity] duration-200 ease-linear motion-reduce:transition-none!",
        "in-data-[collapsible=icon]:pointer-events-none in-data-[collapsible=icon]:-mt-8 in-data-[collapsible=icon]:opacity-0",
        // Collapsed, its text would size the rail's scroll area past the icon width.
        "in-data-[collapsible=icon]:w-0 in-data-[collapsible=icon]:overflow-hidden",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

/**
 * What the group holds, usually a `SidebarMenu`.
 *
 * @param props - Div props; `class` is added to the content's own.
 * @returns The content.
 */
const SidebarGroupContent = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-sidebar="group-content"
      data-slot="sidebar-group-content"
      {...rest}
      class={cn("w-full text-sm", props.class)}
    >
      {props.children}
    </div>
  );
};

export { SidebarGroup, SidebarGroupContent, SidebarGroupLabel };

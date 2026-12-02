/** The parts that arrange a sidebar layout: inset, header, content, footer. */
import type { ComponentProps, JSX } from "@solidjs/web";

import { ScrollArea } from "@ryangreenup/zag-framework-adapter-scroll-area";
import { cn } from "cn";
import { omit } from "solid-js";

import { SIDEBAR_PANEL_MOTION } from "./context.js";

/**
 * The page beside the sidebar.
 *
 * @param props - Main props; `class` is added to the inset's own.
 * @returns The `<main>` element.
 */
const SidebarInset = (props: ComponentProps<"main">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <main
      data-slot="sidebar-inset"
      {...rest}
      class={cn(
        "relative flex w-full flex-1 flex-col bg-background transition-[margin]",
        SIDEBAR_PANEL_MOTION,
        "md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0",
        "md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
        "md:peer-data-[variant=inset]:overflow-hidden md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm",
        props.class,
      )}
    >
      {props.children}
    </main>
  );
};

/**
 * The top of the sidebar, above what scrolls.
 *
 * @param props - Div props; `class` is added to the header's own.
 * @returns The header.
 */
const SidebarHeader = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-sidebar="header"
      data-slot="sidebar-header"
      {...rest}
      class={cn("flex flex-col gap-2 p-2", props.class)}
    >
      {props.children}
    </div>
  );
};

/**
 * The bottom of the sidebar, below what scrolls.
 *
 * @param props - Div props; `class` is added to the footer's own.
 * @returns The footer.
 */
const SidebarFooter = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-sidebar="footer"
      data-slot="sidebar-footer"
      {...rest}
      class={cn("flex flex-col gap-2 p-2", props.class)}
    >
      {props.children}
    </div>
  );
};

interface SidebarContentProps extends ComponentProps<"div"> {
  /** Fade the edges that can still be scrolled towards. Defaults to false. */
  scrollFade?: boolean | undefined;
}

/**
 * The middle of the sidebar, in a scroll area: the groups go here.
 *
 * @param props - Div props for the content, and `scrollFade`.
 * @returns The content.
 */
const SidebarContent = (props: SidebarContentProps): JSX.Element => {
  const rest = omit(props, "scrollFade", "class", "children");
  return (
    <ScrollArea
      class="h-auto min-h-0 w-full flex-1 [--fade-size:3rem]"
      scrollFade={props.scrollFade ?? false}
    >
      <div
        data-sidebar="content"
        data-slot="sidebar-content"
        {...rest}
        class={cn(
          "flex min-h-0 flex-1 flex-col gap-0 in-data-[collapsible=icon]:overflow-hidden",
          props.class,
        )}
      >
        {props.children}
      </div>
    </ScrollArea>
  );
};

export { SidebarContent, SidebarFooter, SidebarHeader, SidebarInset };
export type { SidebarContentProps };

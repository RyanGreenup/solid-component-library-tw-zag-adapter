/**
 * The sidebar itself: a panel fixed to an edge on desktop, a sheet on mobile.
 * The desktop panel leaves a gap of its own width in the layout, so the
 * content beside it moves as it collapses.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import {
  Sheet,
  SheetContent,
  SheetHeader,
} from "@ryangreenup/zag-framework-adapter-sheet";
import { cn } from "cn";
import { Show, children, omit, untrack } from "solid-js";

import {
  SIDEBAR_PANEL_MOTION,
  SidebarPlacementContext,
  useSidebar,
} from "./context.js";

interface SidebarProps extends ComponentProps<"div"> {
  /**
   * What collapsing does on desktop: slide off the screen (`offcanvas`, the
   * default), shrink to a rail of icons (`icon`), or nothing (`none`).
   */
  collapsible?: "icon" | "none" | "offcanvas" | undefined;
  /** The logical edge: `left` is the start edge. Defaults to `left`. */
  placement?: "left" | "right" | undefined;
  /** Defaults to `sidebar`, a panel flush with the edge. */
  variant?: "floating" | "inset" | "sidebar" | undefined;
}

type Placement = NonNullable<SidebarProps["placement"]>;
type Variant = NonNullable<SidebarProps["variant"]>;

const isPadded = (variant: Variant): boolean =>
  variant === "floating" || variant === "inset";

const iconWidth = (variant: Variant): string =>
  isPadded(variant)
    ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
    : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)";

const OWN_PROPS = [
  "class",
  "children",
  "collapsible",
  "placement",
  "variant",
] as const;

const SidebarStatic = (props: SidebarProps): JSX.Element => {
  const rest = omit(props, ...OWN_PROPS);
  return (
    <div
      data-slot="sidebar"
      {...rest}
      class={cn(
        "flex h-full w-(--sidebar-width) shrink-0 flex-col bg-sidebar text-sidebar-foreground",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

const SidebarPanel = (props: {
  children?: JSX.Element;
  placement: Placement;
  variant: Variant;
}): JSX.Element => (
  <div
    class={cn(
      "absolute inset-y-0 z-10 flex h-full w-(--sidebar-width) flex-col transition-[inset-inline-start,inset-inline-end,width]",
      SIDEBAR_PANEL_MOTION,
      props.placement === "left"
        ? "start-0 group-data-[collapsible=offcanvas]:start-[calc(var(--sidebar-width)*-1)]"
        : "end-0 group-data-[collapsible=offcanvas]:end-[calc(var(--sidebar-width)*-1)]",
      isPadded(props.variant) && "p-2",
      props.variant === "sidebar" &&
        (props.placement === "left"
          ? "border-sidebar-border border-e"
          : "border-sidebar-border border-s"),
      iconWidth(props.variant),
    )}
    data-slot="sidebar-container"
  >
    <div
      class="flex size-full min-h-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
      data-sidebar="sidebar"
      data-slot="sidebar-inner"
    >
      {props.children}
    </div>
  </div>
);

const SidebarDesktop = (props: SidebarProps): JSX.Element => {
  const rest = omit(props, ...OWN_PROPS);
  const sidebar = useSidebar();
  const placement = (): Placement => props.placement ?? "left";
  const variant = (): Variant => props.variant ?? "sidebar";
  return (
    <div
      data-collapsible={
        sidebar.state === "collapsed" ? (props.collapsible ?? "offcanvas") : ""
      }
      data-placement={placement()}
      data-slot="sidebar"
      data-state={sidebar.state}
      data-variant={variant()}
      {...rest}
      class={cn(
        "group peer hidden shrink-0 self-stretch text-sidebar-foreground md:block",
        placement() === "right" && "order-last",
        props.class,
      )}
    >
      <div
        class={cn(
          "relative h-full w-(--sidebar-width) bg-transparent transition-[width]",
          SIDEBAR_PANEL_MOTION,
          "group-data-[collapsible=offcanvas]:w-0",
          iconWidth(variant()),
        )}
        data-slot="sidebar-gap"
      />
      <SidebarPanel placement={placement()} variant={variant()}>
        {props.children}
      </SidebarPanel>
    </div>
  );
};

const SidebarCollapsible = (props: SidebarProps): JSX.Element => {
  const sidebar = useSidebar();
  const rest = omit(props, "children");
  // Resolved once, so the same nodes move between the panel and the sheet.
  const resolved = children(() => props.children);
  // The physical edge of the logical one.
  const edge = (): "left" | "right" =>
    ((props.placement ?? "left") === "left") === (sidebar.dir === "ltr")
      ? "left"
      : "right";
  return (
    <Show
      fallback={<SidebarDesktop {...rest}>{resolved()}</SidebarDesktop>}
      when={sidebar.isMobile}
    >
      <Sheet
        onOpenChange={(details) => {
          sidebar.setOpenMobile(details.open);
        }}
        open={sidebar.openMobile}
      >
        <SheetContent
          class="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground"
          data-mobile="true"
          data-sidebar="sidebar"
          data-slot="sidebar"
          showCloseButton={false}
          side={edge()}
          style={{ "--sidebar-width": "18rem" }}
        >
          <SheetHeader
            class="sr-only"
            description="Displays the mobile sidebar."
            title="Sidebar"
          />
          <div class="flex size-full flex-col">{resolved()}</div>
        </SheetContent>
      </Sheet>
    </Show>
  );
};

/**
 * The sidebar. Put it in a `SidebarProvider`, beside a `SidebarInset`. Below
 * the `md` breakpoint it is a sheet, which `SidebarTrigger` opens.
 *
 * @param props - Div props for the desktop root, and the options above.
 * @returns The sidebar.
 */
const Sidebar = (props: SidebarProps): JSX.Element => (
  // oxlint-disable-next-line solid/reactivity -- the edge is read once: the parts below place themselves by it when they mount
  <SidebarPlacementContext value={untrack(() => props.placement ?? "left")}>
    <Show
      fallback={<SidebarStatic {...props} />}
      when={props.collapsible !== "none"}
    >
      <SidebarCollapsible {...props} />
    </Show>
  </SidebarPlacementContext>
);

export { Sidebar };
export type { SidebarProps };

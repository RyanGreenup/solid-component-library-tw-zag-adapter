/**
 * The strip along the sidebar's inner edge: click it to toggle the sidebar,
 * drag it to resize. The width is the wrapper's `--sidebar-width`, written
 * straight to the element while the drag runs.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { omit, onCleanup } from "solid-js";

import type { SidebarContextValue } from "./context.js";

import { useSidebar } from "./context.js";

type RailEvent = PointerEvent & { currentTarget: HTMLButtonElement };

interface DragState {
  moved: boolean;
  startWidth: number;
  startX: number;
  wrapper: HTMLElement;
}

interface RailHandlers {
  onPointerCancel: () => void;
  onPointerDown: (event: RailEvent) => void;
  onPointerMove: (event: RailEvent) => void;
  onPointerUp: (event: RailEvent) => void;
}

// A press that moves less than this is a click.
const DRAG_SLOP = 4;
const MIN_WIDTH = 160;
const MAX_WIDTH = 360;
// How far past the minimum a drag goes before the sidebar collapses.
const COLLAPSE_SLOP = 56;

const resizeSidebar = (
  event: RailEvent,
  drag: DragState,
  sidebar: SidebarContextValue,
): void => {
  const dx = event.clientX - drag.startX;
  if (!drag.moved && Math.abs(dx) < DRAG_SLOP) {
    return;
  }
  drag.moved = true;
  drag.wrapper.dataset["resizing"] = "";
  const root = event.currentTarget.closest<HTMLElement>("[data-slot=sidebar]");
  const direction = root?.dataset["placement"] === "right" ? -1 : 1;
  const raw = drag.startWidth + direction * dx;
  if (raw < MIN_WIDTH - COLLAPSE_SLOP) {
    drag.wrapper.style.setProperty("--sidebar-width", `${MIN_WIDTH}px`);
    sidebar.setOpen(false);
    return;
  }
  if (sidebar.state === "collapsed") {
    sidebar.setOpen(true);
  }
  drag.wrapper.style.setProperty(
    "--sidebar-width",
    `${Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, raw))}px`,
  );
};

const createRailHandlers = (sidebar: SidebarContextValue): RailHandlers => {
  const drag: { current?: DragState } = {};
  const clearDrag = (): void => {
    delete drag.current?.wrapper.dataset["resizing"];
    delete drag.current;
  };
  onCleanup(clearDrag);
  return {
    onPointerCancel: clearDrag,
    onPointerDown: (event): void => {
      if (sidebar.state === "collapsed") {
        return;
      }
      const root = event.currentTarget.closest<HTMLElement>(
        "[data-slot=sidebar]",
      );
      const wrapper = event.currentTarget.closest<HTMLElement>(
        "[data-slot=sidebar-wrapper]",
      );
      if (root === null || wrapper === null) {
        return;
      }
      drag.current = {
        moved: false,
        startWidth: root.offsetWidth,
        startX: event.clientX,
        wrapper,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event): void => {
      if (drag.current !== undefined) {
        resizeSidebar(event, drag.current, sidebar);
      }
    },
    onPointerUp: (event): void => {
      const moved = drag.current?.moved === true;
      clearDrag();
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (!moved) {
        sidebar.toggleSidebar();
      }
    },
  };
};

/**
 * The sidebar's edge, as a control. Put it last inside a `Sidebar`.
 *
 * @param props - Button props. Your pointer handlers run before the rail's.
 * @returns The rail.
 */
const SidebarRail = (props: ComponentProps<"button">): JSX.Element => {
  const rest = omit(props, "class");
  const handlers = createRailHandlers(useSidebar());
  return (
    <button
      {...mergePartProps<ComponentProps<"button">>(
        {
          "aria-label": "Resize or toggle sidebar",
          "data-sidebar": "rail",
          "data-slot": "sidebar-rail",
          tabindex: -1,
          title: "Drag to resize, click to toggle",
          type: "button",
        },
        rest,
        handlers,
      )}
      class={cn(
        "absolute inset-y-0 z-20 hidden w-4 touch-none md:flex",
        "after:absolute after:inset-y-0 after:inset-s-1/2 after:w-[2px] hover:after:bg-sidebar-border",
        "group-data-[placement=left]:-inset-e-4 group-data-[placement=right]:inset-s-0",
        "in-data-[placement=left]:cursor-w-resize in-data-[placement=right]:cursor-e-resize",
        "[[data-placement=left][data-state=collapsed]_&]:cursor-e-resize [[data-placement=right][data-state=collapsed]_&]:cursor-w-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:inset-s-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-placement=left][data-collapsible=offcanvas]_&]:-inset-e-2 [[data-placement=right][data-collapsible=offcanvas]_&]:-inset-s-2",
        props.class,
      )}
    />
  );
};

export { SidebarRail };

/**
 * What the sidebar's parts share: the open state, which `SidebarProvider`
 * owns, and the edge a `Sidebar` is on.
 */
import { createContext, useContext } from "solid-js";

/** The sidebar's state. Read it like props: each read is tracked. */
interface SidebarContextValue {
  /** The reading direction the provider's wrapper inherits. */
  dir: "ltr" | "rtl";
  /** Whether the viewport is narrow enough for the sidebar to be a sheet. */
  isMobile: boolean;
  /** Whether the desktop sidebar is expanded. */
  open: boolean;
  /** Whether the mobile sheet is open. */
  openMobile: boolean;
  setOpen: (open: boolean) => void;
  setOpenMobile: (open: boolean) => void;
  /** `open`, as the word the parts put in `data-state`. */
  state: "collapsed" | "expanded";
  /** Toggle the sheet on mobile, the desktop sidebar otherwise. */
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue>();

/** The edge the nearest `Sidebar` is on. Defaults to the start edge. */
const SidebarPlacementContext = createContext<"left" | "right">("left");

/**
 * The sidebar's state.
 *
 * @returns The state of the nearest `SidebarProvider`. Throws outside one.
 */
const useSidebar = (): SidebarContextValue => useContext(SidebarContext);

/** How the panel, the gap behind it and the inset move when it toggles. */
const SIDEBAR_PANEL_MOTION =
  "duration-200 ease-linear motion-reduce:transition-none! in-data-[resizing]:transition-none!";

export {
  SIDEBAR_PANEL_MOTION,
  SidebarContext,
  SidebarPlacementContext,
  useSidebar,
};
export type { SidebarContextValue };

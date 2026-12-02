/** The package's whole public surface. */
export { useSidebar } from "./context.js";
export type { SidebarContextValue } from "./context.js";
export {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "./group.jsx";
export {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
} from "./layout.jsx";
export type { SidebarContentProps } from "./layout.jsx";
export { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "./menu.jsx";
export type {
  SidebarMenuButtonPartProps,
  SidebarMenuButtonProps,
} from "./menu.jsx";
export { SidebarProvider } from "./provider.jsx";
export type { SidebarProviderProps } from "./provider.jsx";
export { SidebarRail } from "./rail.jsx";
export { Sidebar } from "./sidebar.jsx";
export type { SidebarProps } from "./sidebar.jsx";
export { SidebarTrigger } from "./trigger.jsx";
export { useIsMobile } from "./use-is-mobile.js";

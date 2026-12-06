import type { SidebarMenuButtonProps } from "@ryangreenup/zag-framework-adapter-sidebar";
import type { JSX } from "@solidjs/web";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@ryangreenup/zag-framework-adapter-sidebar";
import {
  HeadContent,
  Link,
  Outlet,
  createLink,
  createRootRoute,
} from "@tanstack/solid-router";
import { For } from "solid-js";

import { useAppState } from "../app-state";

const APP_NAME = "Agenda";

// The pages of the navigation. A route that is brought over later gets its
// entry here.
const PAGES = [
  {
    icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    label: "Home",
    to: "/",
  },
] as const;

type Page = (typeof PAGES)[number];

/** A plain click, with no modifier key: the browser stays on this tab. */
const isPlainClick = (event: MouseEvent): boolean =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

/**
 * A sidebar button that is a router link. `createLink` gives the button the
 * link's props (`href`, `aria-current`, the handlers), and the button renders
 * them on an `<a>`.
 */
const SidebarLink = createLink((props: SidebarMenuButtonProps) => (
  <SidebarMenuButton
    {...props}
    render={(part) => (
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a button's shared props, on a link
      <a {...(part() as object)}>{props.children}</a>
    )}
  />
));

/** One entry of the navigation. On mobile, a click closes the drawer. */
const PageLink = (props: { page: Page }): JSX.Element => {
  const sidebar = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarLink
        activeOptions={{ exact: true }}
        class="aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
        onClick={(event) => {
          if (sidebar.isMobile && isPlainClick(event)) {
            sidebar.setOpenMobile(false);
          }
        }}
        to={props.page.to}
        tooltip={props.page.label}
      >
        <svg
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.6"
          viewBox="0 0 24 24"
        >
          <path d={props.page.icon} />
        </svg>
        <span>{props.page.label}</span>
      </SidebarLink>
    </SidebarMenuItem>
  );
};

/** The logo and the name at the top of the sidebar. */
const SidebarBrand = (): JSX.Element => (
  <div class="flex h-10 items-center gap-2 px-2">
    <svg
      aria-hidden="true"
      class="size-4 shrink-0"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="m12 2 9 5v10l-9 5-9-5V7z" opacity=".25" />
      <path d="m12 2 9 5-9 5-9-5z M12 12l9-5v10l-9 5z" />
    </svg>
    <span class="px-1 text-sm font-semibold in-data-[collapsible=icon]:hidden">
      {APP_NAME}
    </span>
  </div>
);

const Navigation = (): JSX.Element => (
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <SidebarBrand />
    </SidebarHeader>
    <SidebarContent>
      <nav aria-label="Pages">
        <SidebarGroup>
          <SidebarGroupLabel class="font-mono tracking-wider uppercase">
            Pages
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <For each={PAGES}>{(page) => <PageLink page={page} />}</For>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </nav>
    </SidebarContent>
    <SidebarRail />
  </Sidebar>
);

const AppLayout = (): JSX.Element => {
  const appState = useAppState();
  return (
    <>
      <HeadContent />
      <SidebarProvider
        onOpenChange={appState.setSidebarOpen}
        open={appState.sidebarOpen()}
        persist={false}
      >
        <Navigation />
        {/* A wide route must scroll inside itself */}
        <SidebarInset class="min-w-0">
          <header class="border-border bg-background sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <span class="px-1 text-sm font-medium">{APP_NAME}</span>
          </header>
          <Outlet />
        </SidebarInset>
      </SidebarProvider>
    </>
  );
};

// The root route: the site-wide layout every route renders inside, plus the
// not-found boundary. <HeadContent /> renders whatever the matched routes
// declare in their `head` options (titles here).
const Route = createRootRoute({
  component: AppLayout,
  head: () => ({ meta: [{ title: APP_NAME }] }),
  notFoundComponent: () => (
    <div class="flex flex-1 flex-col items-center justify-center gap-2 p-6">
      <h1 class="font-heading text-2xl font-medium">Page Not Found</h1>
      <p class="text-muted-foreground text-sm">
        <Link class="underline underline-offset-4" to="/">
          Go back home
        </Link>
      </p>
    </div>
  ),
});

export { Route };

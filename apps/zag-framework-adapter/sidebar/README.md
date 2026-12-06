# zag-framework-adapter-sidebar

A sidebar for Solid 2: a panel on an edge of the page that collapses, and that
becomes a sheet below the `md` breakpoint. Its state is two booleans, so it has
no machine. Its tooltips and its sheet come from
`@ryangreenup/zag-framework-adapter-tooltip` and
`@ryangreenup/zag-framework-adapter-sheet`, which are on the Zag adapter.

```tsx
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
} from "@ryangreenup/zag-framework-adapter-sidebar";

<SidebarProvider>
  <Sidebar collapsible="icon">
    <SidebarHeader>Agenda</SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Pages</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive tooltip="Home">
                <HomeIcon />
                <span>Home</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
    <SidebarRail />
  </Sidebar>
  <SidebarInset>
    <SidebarTrigger />
    ...
  </SidebarInset>
</SidebarProvider>;
```

`SidebarProvider` owns the state. It starts expanded (`defaultOpen`), or follows
`open` with `onOpenChange`. Ctrl+B and Meta+B toggle it (`shortcut={false}`
turns that off), and a change is kept in the `sidebar_state` cookie
(`persist={false}` turns that off). Set the widths with `--sidebar-width` and
`--sidebar-width-icon` in its `style`. `useSidebar()` returns the state inside
it.

`Sidebar` takes `collapsible` (`offcanvas`, `icon` or `none`), `placement`
(`left`, the start edge, or `right`) and `variant` (`sidebar`, `floating` or
`inset`). `SidebarRail` is its inner edge as a control: click to toggle, drag to
resize.

`SidebarMenuButton` takes an icon first and its label in a `<span>`. Collapsed
to icons, only the icon shows, and `tooltip` names it. To make it a link,
`render` the element and spread the props it is given:

```tsx
<SidebarMenuButton
  render={(part) => (
    <a {...part()} href="/notes">
      <NotesIcon />
      <span>Notes</span>
    </a>
  )}
  tooltip="Notes"
/>
```

## Layout

```text
src/
  index.ts          The whole public surface.
  context.ts        The state the parts share, and useSidebar.
  provider.tsx      SidebarProvider: the state, the shortcut, the wrapper.
  sidebar.tsx       Sidebar: the desktop panel and the mobile sheet.
  layout.tsx        Inset, header, content, footer.
  group.tsx         Group, label, content.
  menu.tsx          Menu, item, button.
  trigger.tsx       SidebarTrigger.
  rail.tsx          SidebarRail.
  use-is-mobile.ts  The breakpoint, as an accessor.
tests/
  sidebar.browser.test.tsx  State, shortcut, sheet, rail and menu, in Chromium.
  structure.test.ts         No source file imports a Zag runtime.
```

## Limits

- No test loads the stylesheet, so nothing checks how the sidebar looks or
  moves.
- These parts of the source package are left out, because the app's layout does
  not use them: `SidebarInput`, `SidebarSeparator`, `SidebarGroupAction`,
  collapsible groups, and `SidebarMenuAction`, `SidebarMenuBadge`,
  `SidebarMenuSkeleton` and the `SidebarMenuSub` parts.

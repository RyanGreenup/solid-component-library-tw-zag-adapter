# Agenda

The shell of the Agenda web app: a Solid 2 app with
[TanStack Router](https://tanstack.com/router) and Tailwind CSS v4. Its UI comes
from the packages under `apps/zag-framework-adapter`, which run Zag machines
through `createZag`.

This is the core layout only: the sidebar, the header, the router and one page.
See "Not brought over" for the rest of the app it came from.

## Commands

Run these in `apps/agenda/web`.

| Task                             | Command                |
| -------------------------------- | ---------------------- |
| Start the dev server (port 3001) | `pnpm run dev`         |
| Build the client and the server  | `pnpm run build`       |
| Lint, format check               | `pnpm run lint`        |
| Type check                       | `pnpm run check-types` |

The UI packages export their TypeScript source, so there is nothing to build
before the app.

## The layout

`src/routes/__root.tsx` is the layout every route renders inside:

- a `Sidebar` with `collapsible="icon"`: it shrinks to a rail of icons, where
  each entry shows its label as a tooltip. Ctrl+B toggles it, and its edge drags
  to resize. Below the `md` breakpoint it is a sheet, which a click on an entry
  closes;
- a header with the `SidebarTrigger` and the name of the app;
- the route, in an `Outlet`.

An entry of the navigation is a `SidebarMenuButton` that renders a router link
(`SidebarLink`). The pages are the `PAGES` table at the top of the file: add a
route under `src/routes` and an entry there.

`src/app-state.tsx` holds the UI state that every route shares, which is whether
the sidebar is open. It sits above the router, so it survives navigation.

The app runs in the start mode of the Solid plugin, in client rendering:
`src/document.tsx` stands in for `index.html`, and the plugin mounts
`src/root.tsx` in its body.

## Styles

`src/styles/index.css` imports Tailwind, the design system and its shadcn theme,
then sets the colours of this app over the theme. It registers
`apps/zag-framework-adapter` as a Tailwind source, because the UI packages are
linked through `node_modules`, which automatic source detection skips.

## Layout

```text
src/
  root.tsx           The router and the providers around it.
  document.tsx       The document shell.
  app-state.tsx      The state every route shares.
  routeTree.gen.ts   Written by the router plugin from src/routes.
  routes/
    __root.tsx       The layout: sidebar, header, outlet.
    index.tsx        The home page.
  styles/index.css   Tailwind, the design system, the app's colours.
```

## Not brought over

The source app has more than its layout. These are left out until the UI
packages they need are on the Zag adapter:

- the routes: the task workspace, the notes, the editor, the terminals, the tree
  view and the sandbox;
- the database (Drizzle and SQLite), TanStack Query and the server functions.
  The name of the app and the title of the sidebar were editable settings there;
  here they are fixed text;
- the search button in the header and the command palette behind it;
- the installable app (the service worker and the update banner);
- the end-to-end tests, which cover the task workspace.

## Limits

- The app has no tests of its own. The sidebar, the sheet and the tooltip are
  tested in their packages.

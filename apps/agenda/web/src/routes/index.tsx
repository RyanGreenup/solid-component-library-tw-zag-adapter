import type { JSX } from "@solidjs/web";

import { createFileRoute } from "@tanstack/solid-router";

const Home = (): JSX.Element => (
  <div class="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
    <h1 class="font-heading text-2xl font-medium">Agenda</h1>
    <p class="text-muted-foreground max-w-prose text-sm">
      This is the shell of the app: the sidebar, the header and the router. The
      sidebar collapses to a rail of icons with Ctrl+B, its edge drags to
      resize, and on a narrow screen it becomes a sheet.
    </p>
  </div>
);

const Route = createFileRoute("/")({
  component: Home,
  head: () => ({ meta: [{ title: "Home - Agenda" }] }),
});

export { Route };

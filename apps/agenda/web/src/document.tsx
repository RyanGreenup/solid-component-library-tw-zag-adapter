import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";

import { HydrationScript } from "@solidjs/web";

/**
 * The document shell, which stands in for `index.html`. The Solid plugin
 * renders it once at build time and mounts the app in its body. It must
 * render the whole `<html>` and ships no client JavaScript.
 *
 * @param props - The app, as children.
 * @returns The whole document.
 */
// The Solid plugin takes the document shell from the default export
// oxlint-disable-next-line import/no-default-export
export default function Document(props: ParentProps): JSX.Element {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <link href="/favicon.ico" rel="icon" sizes="48x48" />
        <link href="/logo.svg" rel="icon" type="image/svg+xml" />
        <meta
          content="#ffffff"
          media="(prefers-color-scheme: light)"
          name="theme-color"
        />
        <meta
          content="#0a0a0a"
          media="(prefers-color-scheme: dark)"
          name="theme-color"
        />
        <title>Agenda</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}

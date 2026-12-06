# zag-framework-adapter-dialog

A dialog for Solid 2, as parts. It is `@zag-js/dialog` run through `createZag`,
with `createPresence` keeping the box mounted while it animates out. Both come
from `@ryangreenup/zag-framework-adapter-lib`. The parts hold no state of their
own. They are styled with Tailwind classes over the tokens of
`@ryangreenup/design-system`.

```tsx
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@ryangreenup/zag-framework-adapter-dialog";

<Dialog>
  <DialogTrigger>Edit profile</DialogTrigger>
  <DialogContent size="lg">
    <DialogHeader
      title="Edit profile"
      description="Update your public details."
    />
    <DialogBody scrollFade>Profile settings</DialogBody>
    <DialogFooter>
      <DialogClose>Save changes</DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>;
```

`Dialog` takes the props of the Zag dialog machine, among them `open` with
`onOpenChange` (controlled), `defaultOpen`, `modal`, `role`, `initialFocusEl`
and `closeOnInteractOutside`. It is modal by default, mounts its content when it
first opens and unmounts it once closed; `lazyMount={false}` and
`unmountOnExit={false}` turn those off. A nonmodal dialog has no scrim and does
not lock scroll.

`DialogContent` includes its portal, scrim, positioner and a corner close
button; do not wrap it in another positioner. On a small screen it sticks to the
bottom edge. `showCloseButton={false}` and `bottomStickOnMobile={false}` turn
those off. Sizes are `sm`, `md` (the default), `lg`, `xl`, `2xl` to `6xl` and
`fullscreen`. `positionerClassName` goes on the fixed wrapper.

`DialogHeader` takes `title` and `description`, or turns a plain text child into
the title. `DialogFooter showCloseButton` adds a close action. `DialogTrigger`
and `DialogClose` are unstyled buttons: pass `class`. On those two the machine's
own props (`id`, `onClick`, the ARIA state) win over yours.

When something outside the parts needs the dialog's API, call `useDialog()` and
hand the result to `<DialogRootProvider value={dialog}>` in place of `Dialog`.
Inside the parts, `useDialogContext()` returns the same thing: `api`, the
machine's API, and `presence`.

## Styles

The package ships no stylesheet. The app imports Tailwind and the design system,
and adds this package's source to Tailwind's scan:

```css
@import "tailwindcss";
@import "@ryangreenup/design-system/base.css";
@import "@ryangreenup/design-system/themes/shadcn.css";
@source "../node_modules/@ryangreenup/zag-framework-adapter-dialog/src";
```

Every part has a `data-slot` (`dialog-trigger`, `dialog-overlay`,
`dialog-positioner`, `dialog-content`, `dialog-header`, `dialog-title`,
`dialog-description`, `dialog-body`, `dialog-footer`, `dialog-close`), which the
themes use to restyle it, next to Zag's own `data-scope="dialog"` and
`data-part`. The two buttons the dialog renders itself also carry `data-button`,
`data-variant` and `data-size`. `class` on a styled part is added after the
part's own classes; it is not merged, so to replace a utility use a theme rule
or the `!` modifier.

The box and the scrim animate on `data-state`. The box stays in the DOM until
its exit animation ends. With no animation it leaves one frame after closing.

## Layout

```text
src/
  index.ts            The whole public surface.
  dialog.tsx          useDialog, the context, and the parts on the machine.
  dialog-parts.tsx    Header, title, description, body, footer.
  dialog-classes.ts   The Tailwind classes.
tests/
  dialog.browser.test.tsx    The parts, in Chromium: focus, outside presses,
                             nesting, nonmodal, hook-backed roots.
  dialog-lifecycle.test.tsx  Controlled round trips and unmounting, in jsdom,
                             under the Solid diagnostics guard.
  structure.test.ts          No source file imports a Zag runtime.
  support/harness.ts         settleFrames and the Solid diagnostics guard.
```

`pnpm test` runs both projects. The browser one needs Playwright's Chromium
(`pnpm exec playwright install chromium`).

## No build step

The package exports its TypeScript source. A Solid component has to be compiled
by the app that uses it, with that app's Solid compiler settings, so a workspace
app imports the source and its own Vite build compiles it. Add a build when the
package is published.

## Limits

- No test loads the stylesheet, so nothing checks how the dialog looks. Scroll
  lock is not tested either.
- There is no `Button` package yet. The corner and footer close buttons carry a
  copy of the design system's button classes, in `dialog-classes.ts`.
- `tests/support/harness.ts` copies three helpers from the adapter library's
  tests. When a third component package needs them, give the library a
  `./testing` export and delete the copy.

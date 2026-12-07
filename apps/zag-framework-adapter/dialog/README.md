# zag-framework-adapter-dialog

A dialog for Solid 2, as parts. It is `@zag-js/dialog` run through `createZag`,
with `createPresence` keeping the box mounted while it animates out. Both come
from `@ryangreenup/zag-framework-adapter-lib`. The parts hold no state of their
own. They are styled with Tailwind classes over the tokens of
`@ryangreenup/design-system`, and built from two sibling packages: the close
buttons are `@ryangreenup/zag-framework-adapter-button` and the body scrolls in
`@ryangreenup/zag-framework-adapter-scroll-area`.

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
and `DialogClose` are unstyled buttons: pass `class`, or `render` another
element in their place:

```tsx
<DialogTrigger
  render={(props) => (
    <Button {...props()} variant="outline">
      Edit profile
    </Button>
  )}
/>
```

Spread the props onto the element you render; it supplies its own children.

On every part, your event handlers and `ref` run before the machine's, and your
`style` is merged with the machine's, whose declarations win. The machine keeps
`id`, the ARIA state and `data-state`.

Your `onClick` on a `DialogTrigger` or a `DialogClose` can stop the machine:
call `event.preventDefault()` and the dialog stays as it is.

```tsx
<DialogClose
  onClick={(event) => {
    if (!form.reportValidity()) {
      event.preventDefault();
    }
  }}
>
  Save changes
</DialogClose>
```

To close only after something async, such as a save, control `open` on `Dialog`
instead.

The two button parts refuse, in their types, the props the machine would
replace: `id`, `type`, `dir` and the ARIA state on the trigger, `type` and `dir`
on a close button. Set them on the root:
`<Dialog ids={{ trigger: "open-profile" }}>` names the parts, and `dir` sets the
direction.

When something outside the parts needs the dialog's API, call `useDialog()` and
hand the result to `<DialogRootProvider value={dialog}>` in place of `Dialog`.
Inside the parts, `useDialogContext()` returns the same thing: `api`, the
machine's API, and `presence`.

## Styles

The package ships no stylesheet. The app imports Tailwind and the design system,
and adds the source of this package and of the two it is built from to
Tailwind's scan:

```css
@import "tailwindcss";
@import "@ryangreenup/design-system/base.css";
@import "@ryangreenup/design-system/themes/shadcn.css";
@source "../node_modules/@ryangreenup/zag-framework-adapter-dialog/src";
@source "../node_modules/@ryangreenup/zag-framework-adapter-button/src";
@source "../node_modules/@ryangreenup/zag-framework-adapter-scroll-area/src";
```

Every part has a `data-slot` (`dialog-trigger`, `dialog-overlay`,
`dialog-positioner`, `dialog-content`, `dialog-header`, `dialog-title`,
`dialog-description`, `dialog-body`, `dialog-footer`, `dialog-close`), which the
themes use to restyle it, next to Zag's own `data-scope="dialog"` and
`data-part`. `class` on a styled part is merged with the part's own classes by
`cn`, so a utility you pass replaces the one it conflicts with.
`dialogContentVariants` and `dialogOverlayVariants` are exported for content
built by hand.

The box and the scrim animate on `data-state`. The box stays in the DOM until
its exit animation ends. With no animation it leaves one frame after closing.

## Layout

```text
src/
  index.ts            The whole public surface.
  dialog.tsx          useDialog, the context, and the parts on the machine.
  dialog-parts.tsx    Header, title, description, body, footer.
  dialog-variants.ts  The look of the scrim and the box.
tests/
  dialog.browser.test.tsx    The parts, in Chromium: focus, outside presses,
                             nesting, nonmodal, hook-backed roots.
  dialog-page.browser.test.tsx  What a modal does to the page and undoes: focus
                             trap, scroll lock, hidden siblings, released on
                             close, on unmount while open and after an exit
                             animation.
  dialog-lifecycle.test.tsx  Controlled round trips and unmounting, in jsdom,
                             under the Solid diagnostics guard.
  owned-props.test.tsx       The props the button parts refuse are the ones the
                             machine sets.
  structure.test.ts          No source file imports a Zag runtime.
  support/harness.ts         settleFrames and the Solid diagnostics guard. No
                             Node imports, so the browser tests use it too.
```

`pnpm test` runs both projects. The browser one needs Playwright's Chromium
(`pnpm exec playwright install chromium`).

## No build step

The package exports its TypeScript source. A Solid component has to be compiled
by the app that uses it, with that app's Solid compiler settings, so a workspace
app imports the source and its own Vite build compiles it. Add a build when the
package is published.

## Limits

- No test loads the stylesheet, so nothing checks how the dialog looks.
- `tests/support/harness.ts` copies two helpers, and the two they are built
  from, from the adapter library's tests. When a third component package needs
  them, give the library a `./testing` export and delete the copy.

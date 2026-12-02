# zag-framework-adapter-sheet

A sheet for Solid 2: a dialog that slides in from an edge of the screen. It has
no machine of its own. The root is the `Dialog` of
`@ryangreenup/zag-framework-adapter-dialog`, so focus, dismissal and scroll lock
are the dialog's. This package is the box on its edge and the scrim.

```tsx
import {
  Sheet,
  SheetContent,
  SheetHeader,
} from "@ryangreenup/zag-framework-adapter-sheet";

<Sheet open={open()} onOpenChange={(details) => setOpen(details.open)}>
  <SheetContent side="left">
    <SheetHeader title="Navigation" description="Pick a page." />
    ...
  </SheetContent>
</Sheet>;
```

`Sheet` takes the props of `Dialog`. `SheetContent` includes its portal, scrim
and a corner close button; `side` is `top`, `right` (the default), `bottom` or
`left`, and `showCloseButton={false}` leaves the button out. `SheetHeader` takes
`title` and `description`, which name and describe the sheet.

To open a sheet from a button, put a `DialogTrigger` from the dialog package
inside `Sheet`. `DialogClose`, `DialogBody` and `DialogFooter` work inside
`SheetContent` too.

## Layout

```text
src/
  index.ts   The whole public surface.
  sheet.tsx  Sheet, SheetContent and SheetHeader.
tests/
  sheet.browser.test.tsx  Sides, naming and closing, in Chromium.
  structure.test.ts       No source file imports a Zag runtime.
```

## Limits

- No test loads the stylesheet, so nothing checks the slide animation.
- The parts of the source package that the sidebar does not need are left out:
  the inset variant, and `SheetTrigger`, `SheetBody`, `SheetFooter` and
  `SheetClose` under their own names.

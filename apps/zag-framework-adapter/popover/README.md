# zag-framework-adapter-popover

A popover for Solid 2, as parts. It is `@zag-js/popover` run through
`createZag`, with `createPresence` keeping the box mounted while it animates
out. Both come from `@ryangreenup/zag-framework-adapter-lib`. The parts and
their classes follow nov-14's `ui-popover`, which ran the same machine through
Ark UI.

```tsx
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
} from "@ryangreenup/zag-framework-adapter-popover";

<Popover>
  <PopoverTrigger
    render={(props) => (
      <Button {...props()} variant="outline">
        Notification settings
      </Button>
    )}
  />
  <PopoverContent showCloseButton>
    <PopoverArrow />
    <PopoverHeader
      description="Choose how updates arrive."
      title="Notifications"
    />
    <PopoverBody>Receive a daily digest.</PopoverBody>
    <PopoverFooter>
      <PopoverClose>Save preferences</PopoverClose>
    </PopoverFooter>
  </PopoverContent>
</Popover>;
```

`Popover` takes the props of the Zag popover machine, among them `modal` (true
by default: focus stays in the box), `positioning`, `open` with `onOpenChange`,
`closeOnEscape` and `closeOnInteractOutside`.

`PopoverTrigger` and `PopoverClose` are unstyled buttons: pass `class`, or
`render` another element in their place and spread the props they are given.
Your event handlers run before the machine's. `PopoverClose` is named by its
text: the machine's own label for it is dropped.

`PopoverContent` includes its portal and positioner. It is in the DOM only while
the popover is open or animating out. `PopoverHeader` takes `title` and
`description`, or children; plain text becomes the title. `PopoverBody` scrolls
in the adapter's `ScrollArea`.

## Layout

```text
src/
  index.ts     The whole public surface.
  popover.tsx  The machine, the context and the parts.
tests/
  popover.browser.test.tsx  Naming, the close parts, nonmodal and Escape, in Chromium.
  structure.test.ts         No source file imports a Zag runtime.
```

## Limits

- There is no `PopoverAnchor`. Position against another element with
  `positioning.getAnchorRect`.
- No test loads the stylesheet, so nothing checks how the popover looks.

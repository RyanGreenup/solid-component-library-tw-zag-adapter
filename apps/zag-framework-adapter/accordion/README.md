# zag-framework-adapter-accordion

An accordion for Solid 2, styled with the tokens of
`@ryangreenup/design-system`. `@zag-js/accordion` runs behind `createZag` and
decides which items are open. Each item also runs `@zag-js/collapsible` for its
panel, as Ark's accordion does.

```tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@ryangreenup/zag-framework-adapter-accordion";

<Accordion defaultValue={["details"]}>
  <AccordionItem value="details">
    <AccordionTrigger>Details</AccordionTrigger>
    <AccordionContent>Expandable content</AccordionContent>
  </AccordionItem>
</Accordion>;
```

- `Accordion` takes the machine's props: `value` and `defaultValue` (arrays of
  item values), `onValueChange`, `multiple`, `collapsible`, `disabled`,
  `orientation` and `dir`. It is collapsible by default, so a second click
  closes the open item.
- Vertical panels mount when they first open and unmount once closed. Horizontal
  panels stay mounted, so they keep their width. `lazyMount` and `unmountOnExit`
  change this.
- `AccordionItem` takes `value` and `disabled`. `AccordionTrigger` adds a
  chevron; horizontal triggers read sideways and have none.
- `useAccordion()` returns the machine's API. A reader of one of its fields,
  such as `value`, re-runs only when that field changes.
- `useAccordionItemState()` returns the nearest item's `expanded`, `focused` and
  `disabled`, one memo each. A reader of `expanded` does not re-run when focus
  moves, though `getItemState` changes on every machine update.
- Themes find the parts by `data-slot`: `accordion`, `accordion-item`,
  `accordion-trigger`, `accordion-trigger-icon` and `accordion-content`.

## Motion

The item's collapsible measures its panel into `--height` and `--width`. The
panel slides on them with the design system's `slideDown`, `slideUp`, `slideIn`
and `slideOut` keyframes, and stays in the DOM until the closing animation ends.
A panel that starts open has no `data-state`, so nothing animates on load. That
replaces nov-14's `accordion.css` and its `data-motion` flag.

## Differences from nov-14

It is nov-14's `ui-accordion` without Ark UI.

- **Keyboard.** At Zag 2.0.0-next.4 the accordion machine handles no keys. So
  the trigger moves focus itself, as Zag 1 did. The arrow keys follow the
  orientation, and in a right-to-left horizontal accordion the left arrow moves
  forward. Home and End go to the ends. Focus wraps around and skips disabled
  items.
- **Exports.** There is no `AccordionRootProvider` and there are no Ark context
  components. `useAccordionState` and `memoFields` are gone too: a reader of one
  field of `createZag`'s API (`value`, `focusedValue`) already re-runs only when
  that field changes.

## Layout

```text
src/
  index.ts          The whole public surface.
  accordion.tsx     The parts and their two machines.
  trigger-keys.ts   Arrow, Home and End focus moves between triggers.
tests/
  accordion.browser.test.tsx  Opening, closing, motion and keys, in Chromium.
  structure.test.ts           No source file imports a Zag runtime.
```

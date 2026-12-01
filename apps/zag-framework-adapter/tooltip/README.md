# zag-framework-adapter-tooltip

A tooltip for Solid 2, as parts. It is `@zag-js/tooltip` run through
`createZag`, with `createPresence` keeping the box mounted while it animates
out. Both come from `@ryangreenup/zag-framework-adapter-lib`. The parts hold no
state of their own, and are styled with Tailwind classes over the tokens of
`@ryangreenup/design-system`.

```tsx
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ryangreenup/zag-framework-adapter-tooltip";

<Tooltip>
  <TooltipTrigger>Save</TooltipTrigger>
  <TooltipContent>Save the file</TooltipContent>
</Tooltip>;
```

`Tooltip` takes the props of the Zag tooltip machine, among them `openDelay` (0
by default), `closeDelay` (100), `positioning` (above the trigger, 4px away),
`disabled`, and `open` with `onOpenChange`.

`TooltipTrigger` is an unstyled button: pass `class`, or `render` another
element in its place and spread the props it is given onto that element. Your
event handlers run before the machine's. The machine keeps the trigger's `id`;
set it with `ids={{ trigger: "..." }}` on `Tooltip`.

`TooltipContent` includes its portal, positioner and arrow. It is in the DOM
only while the tooltip is open or animating out.

## Layout

```text
src/
  index.ts     The whole public surface.
  tooltip.tsx  The machine, the context and the three parts.
tests/
  tooltip.browser.test.tsx  Focus, hover, disabled and render, in Chromium.
  structure.test.ts         No source file imports a Zag runtime.
```

## Limits

- No test loads the stylesheet, so nothing checks how the tooltip looks.
- A tooltip closes on Escape through the machine. No test covers it.
- There is no provider for shared delays. Each `Tooltip` takes its own.

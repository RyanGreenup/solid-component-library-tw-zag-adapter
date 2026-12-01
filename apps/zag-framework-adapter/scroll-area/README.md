# zag-framework-adapter-scroll-area

A scroll area for Solid 2: a viewport that scrolls natively, with the design
system's scrollbars in place of the browser's. It is `@zag-js/scroll-area` run
through `createZag` from `@ryangreenup/zag-framework-adapter-lib`.

```tsx
import { ScrollArea } from "@ryangreenup/zag-framework-adapter-scroll-area";

<ScrollArea class="h-64" scrollFade>
  <LongList />
</ScrollArea>;
```

Give it a height, or put it where a parent bounds it: it fills what it is given
and scrolls the rest. Both scrollbars are included and show only on an axis that
overflows. A viewport that overflows is focusable, so the keyboard can scroll
it.

- `scrollFade` fades the top and bottom edges that can still be scrolled
  towards. The fade is `--fade-size` deep (1.5rem).
- `viewportRef` receives the element that scrolls. The root does not scroll.
- `class` and `style` go on the root and are merged with its own. Where a
  `style` declaration conflicts with the machine's, the machine's wins.
- `useScrollArea()`, inside the area, returns the machine's API: `scrollTo`,
  `scrollToEdge`, `hasOverflowX`, `hasOverflowY`, `isAtTop` and the other edges.

Parts carry `data-slot`: `scroll-area`, `scroll-area-viewport`,
`scroll-area-content`, `scroll-area-scrollbar`, `scroll-area-thumb`,
`scroll-area-corner`. The root and the viewport also carry `data-overflow-x`,
`data-overflow-y` and `data-at-top`, `-bottom`, `-left`, `-right`.

## Styles

The package ships no stylesheet. See the Styles section of the dialog's README:
import Tailwind and `@ryangreenup/design-system`, and add this package's `src`
to Tailwind's scan with `@source`.

## Tests

`pnpm test` runs two projects. `scroll-area.browser.test.tsx` runs in Chromium,
because overflow needs real layout; it needs Playwright's Chromium
(`pnpm exec playwright install chromium`). `structure.test.ts` runs in Node and
checks that no source file imports a Zag runtime.

## Limits

- No test loads the stylesheet, so nothing checks how the scrollbars look.
- The machine's `dir` and `ids` props are not exposed.

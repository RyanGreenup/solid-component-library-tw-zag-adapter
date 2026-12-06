# zag-framework-adapter-button

The design system's button for Solid 2. It has no machine: it is a native
`<button>` with `tailwind-variants` for its look and a loading state.

```tsx
import { Button } from "@ryangreenup/zag-framework-adapter-button";

<Button variant="outline" size="sm" onClick={save}>
  Save
</Button>;
```

- `variant`: `default`, `destructive`, `ghost`, `link`, `outline`, `secondary`.
- `size`: `xs`, `sm`, `md` (the default), `lg`, `xl`, and `icon-xs` to `icon-xl`
  for a square button.
- `pill` rounds it fully. `clickEffect={false}` stops it shrinking while
  pressed.
- `isLoading` disables it and shows a spinner over the label. The label stays
  mounted, so the button keeps its name and its width.
- `type` defaults to `button`, not the browser's `submit`.

`class` is merged with the button's own classes by `cn`, so a utility you pass
replaces the one it conflicts with. `buttonVariants` is exported for an element
that should look like a button without being one.

Themes find a button by `data-button`, with `data-variant` and `data-size`.
`data-slot` is `button` unless the caller sets another, as a dialog's close
button does; `data-button` stays either way.

## Styles

The package ships no stylesheet. See the Styles section of the dialog's README:
import Tailwind and `@ryangreenup/design-system`, and add this package's `src`
to Tailwind's scan with `@source`.

## Tests

`pnpm test` runs in Chromium, because one test measures the button's width. It
needs Playwright's Chromium (`pnpm exec playwright install chromium`).
`tests/test.css` compiles the button's classes with plain Tailwind, without the
design system: enough for layout, not for colour.

## Limits

- There is no `render` or `asChild` prop: a `Button` is always a `<button>`. For
  a link that looks like a button, put `buttonVariants()` on the `<a>`.
- The spinner is an inline SVG. Move it out when a second component needs one.

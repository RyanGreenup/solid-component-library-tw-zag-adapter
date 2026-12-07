# zag-framework-adapter-kbd

Keyboard keys and chords for Solid 2, styled with the tokens of
`@ryangreenup/design-system`. It has no machine.

```tsx
import { Kbd, KbdGroup } from "@ryangreenup/zag-framework-adapter-kbd";

<KbdGroup>
  <Kbd variant="outline">Ctrl</Kbd>
  <Kbd>K</Kbd>
</KbdGroup>;
```

## Props

- `Kbd` takes native `<kbd>` props and `variant`: `default` (the default, a
  filled key) or `outline` (a bordered key).
- `KbdGroup` takes native `<kbd>` props. It sets `dir="ltr"`, so a chord keeps
  its press order inside right-to-left content. Pass `dir` to override it.

Inside a tooltip's content (`data-slot="tooltip-content"`) a key switches to the
tooltip's colors.

## Styling hooks

- `data-slot="kbd"` and `data-variant` on each key.
- `data-slot="kbd-group"` on a chord.

The Tailwind app must scan this package's source; the Storybook app does so
through its `@source` of `apps/zag-framework-adapter`.

## Differences from nov-14

It is nov-14's `ui-kbd` without Ark UI's element factory:

- It renders plain `<kbd>` elements, so Ark's `asChild` prop is gone.
- `Kbd` adds `data-variant`, like the adapter's `badge`, so themes can target
  the variant without matching classes.
- `kbdVariants` and the `KbdVariant` type are exported.

## Layout

```text
src/
  index.ts  The whole public surface.
  kbd.tsx   The key, its variants and the chord group.
tests/
  kbd.test.tsx  Variants, slots and RTL chord order, in Chromium.
```

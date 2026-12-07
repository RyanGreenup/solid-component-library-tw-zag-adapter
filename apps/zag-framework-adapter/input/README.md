# zag-framework-adapter-input

A text input for Solid 2, styled with the tokens of
`@ryangreenup/design-system`. It has no machine: a text field is the browser's
own, so the package is only its sizes, as `button` is.

```tsx
import { Input } from "@ryangreenup/zag-framework-adapter-input";

<Input placeholder="you@example.com" size="sm" type="email" />;
```

`size` is `sm`, `md` (the default) or `lg`. Themes find the input by
`data-slot="input"` and `data-size`. Every other prop goes to the `<input>`.

It is nov-14's `ui-input` without Ark UI's field wiring, so it takes no label or
invalid state from a field: pair it with a `<label>` and set `aria-invalid`
yourself.

## Layout

```text
src/
  index.ts   The whole public surface.
  input.tsx  The input and its variants.
tests/
  input.test.tsx  Size, type, class and typing, in Chromium.
```

# zag-framework-adapter-textarea

A textarea for Solid 2 that grows with its content, styled with the tokens of
`@ryangreenup/design-system`. It has no machine.

```tsx
import { Textarea } from "@ryangreenup/zag-framework-adapter-textarea";

<Textarea placeholder="Notes" />;
```

Every prop goes to the `<textarea>`. Themes find it by `data-slot="textarea"`.

It is nov-14's `ui-textarea` without Ark UI's field wiring, so it takes no
label, disabled or invalid state from a field: pair it with a `<label>` and set
`disabled` and `aria-invalid` yourself.

## Layout

```text
src/
  index.ts      The whole public surface.
  textarea.tsx  The textarea.
tests/
  textarea.test.tsx  Class, typing, label and disabled, in Chromium.
```

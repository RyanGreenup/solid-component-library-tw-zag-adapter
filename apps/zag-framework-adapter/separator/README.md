# zag-framework-adapter-separator

A separator for Solid 2: a line between groups of content, styled with the
tokens of `@ryangreenup/design-system`. It has no machine.

```tsx
import { Separator } from "@ryangreenup/zag-framework-adapter-separator";

<Separator />;
<Separator orientation="vertical" />;
```

`orientation` is `horizontal` (the default) or `vertical`. Themes find it by
`data-slot="separator"` and `data-orientation`.

It is nov-14's `ui-separator` without Ark UI's element factory.

## Layout

```text
src/
  index.ts       The whole public surface.
  separator.tsx  The separator.
tests/
  separator.test.tsx  Role and orientation, in Chromium.
```

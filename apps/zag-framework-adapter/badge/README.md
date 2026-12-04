# zag-framework-adapter-badge

A badge for Solid 2: a short label for a status, a count or a tag, styled with
the tokens of `@ryangreenup/design-system`. It has no machine.

```tsx
import { Badge } from "@ryangreenup/zag-framework-adapter-badge";

<Badge variant="success" pill>
  Published
</Badge>;
```

`variant` is `default`, `secondary`, `outline`, `ghost`, `link`, `destructive`,
`info`, `success` or `warning`; `size` is `sm`, `md` (the default) or `lg`;
`pill` rounds it fully. Themes find it by `data-slot="badge"`, `data-variant`
and `data-size`.

`render` puts the badge on another element, such as a link, with no wrapper:
spread the props it is given onto that element, which supplies its own children.
`ref` reaches the default `<span>` only.

It is nov-14's `ui-badge` without Ark UI's element factory.

## Layout

```text
src/
  index.ts   The whole public surface.
  badge.tsx  The badge and its variants.
tests/
  badge.test.tsx  Variants and `render`, in Chromium.
```

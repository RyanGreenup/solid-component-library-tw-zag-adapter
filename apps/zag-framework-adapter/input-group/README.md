# zag-framework-adapter-input-group

An input or textarea with addons for Solid 2: icons, text and buttons inside the
same box, styled with the tokens of `@ryangreenup/design-system`. It has no
machine. The combobox builds its input from it.

```tsx
import SearchIcon from "@lucide/solid/icons/search";
import XIcon from "@lucide/solid/icons/x";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@ryangreenup/zag-framework-adapter-input-group";

<InputGroup>
  <InputGroupAddon>
    <SearchIcon aria-hidden="true" />
  </InputGroupAddon>
  <InputGroupInput aria-label="Search" type="search" />
  <InputGroupAddon align="inline-end">
    <InputGroupButton aria-label="Clear search" size="icon-xs">
      <XIcon aria-hidden="true" />
    </InputGroupButton>
  </InputGroupAddon>
</InputGroup>;
```

- `InputGroup` takes `size` (`sm`, `md` or `lg`), which its `InputGroupInput`
  follows unless given its own.
- `InputGroupAddon` takes `align`: `inline-start` (the default) or `inline-end`
  beside the input, `block-start` or `block-end` above or below it. A click on
  an addon focuses the control, as a click on a label does; a click on a button
  inside it is left to the button.
- `InputGroupButton` is the adapter's `Button`, ghost and extra small unless
  told otherwise. `InputGroupText` is muted inline text.
- `InputGroupInput` and `InputGroupTextarea` are the adapter's `Input` and
  `Textarea` without their own border.

It is nov-14's `ui-input-group` without Ark UI's element factory.

## Layout

```text
src/
  index.ts         The whole public surface.
  input-group.tsx  The group and its parts.
tests/
  input-group.test.tsx  Parts, sizes and addon focus, in Chromium.
```

# zag-framework-adapter-number-input

A number input for Solid 2, as parts. It is `@zag-js/number-input` run through
`createZag` from `@ryangreenup/zag-framework-adapter-lib`. The parts and their
classes follow nov-14's `ui-number-input`, which ran the same machine through
Ark UI.

```tsx
import {
  NumberInput,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputScrubber,
} from "@ryangreenup/zag-framework-adapter-number-input";

<NumberInput defaultValue={2} max={10} min={0} name="quantity">
  <NumberInputScrubber>Quantity</NumberInputScrubber>
  <NumberInputGroup>
    <NumberInputDecrement />
    <NumberInputInput />
    <NumberInputIncrement />
  </NumberInputGroup>
</NumberInput>;
```

`NumberInput` takes the props of the Zag number-input machine (`value` and
`onValueChange`, `defaultValue`, `min`, `max`, `step`, `formatOptions`,
`disabled`, `name` and the rest) and `size` (`sm`, `md` or `lg`), which the
input and the buttons follow. It submits the number under `name` through a
hidden input. `value` is a number, or `null` for empty.

`NumberInputScrubber` is the label; dragging it sideways steps the value. The
two stepper buttons are named "Decrement" and "Increment" unless you pass
`aria-label`.

For a layout the parts do not cover, read the machine with `useNumberInput()`
inside a `NumberInput` and spread `getControlProps()`, `getInputProps()` and the
trigger props yourself. The datatable's range filter does this.

## Layout

```text
src/
  index.ts          The whole public surface.
  number-input.tsx  The machine, the context and the parts.
tests/
  number-input.browser.test.tsx  Buttons, typing, the arrow keys, bounds and form data, in Chromium.
  structure.test.ts              No source file imports a Zag runtime.
```

## Limits

- No test drags the scrubber.
- No test loads the stylesheet, so nothing checks how the input looks.

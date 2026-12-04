# zag-framework-adapter-checkbox

A checkbox and a checkbox group for Solid 2. The checkbox is `@zag-js/checkbox`
run through `createZag` from `@ryangreenup/zag-framework-adapter-lib`. Zag has
no group machine, so the group is plain Solid, as it is in Ark UI. The parts and
their classes follow nov-14's `ui-checkbox`, which ran the same machine through
Ark UI.

```tsx
import {
  Checkbox,
  CheckboxGroup,
  CheckboxLabel,
} from "@ryangreenup/zag-framework-adapter-checkbox";

<Checkbox name="terms">
  <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
</Checkbox>;

<CheckboxGroup defaultValue={["email"]} name="channels">
  <div class="flex items-center gap-2">
    <Checkbox value="email">
      <CheckboxLabel>Email notifications</CheckboxLabel>
    </Checkbox>
  </div>
  <div class="flex items-center gap-2">
    <Checkbox value="sms">
      <CheckboxLabel>SMS notifications</CheckboxLabel>
    </Checkbox>
  </div>
</CheckboxGroup>;
```

`Checkbox` draws the box (a `<label>`, `data-slot="checkbox"`), its control, a
check and a dash indicator, and a visually hidden native
`<input type="checkbox">`. Its children render after the box, inside its
context: put a `CheckboxLabel` there, a native `<label for>` that names the
input and toggles it on click. Lay the box and label out yourself, for example
in a `flex items-center gap-2` row. Without a `CheckboxLabel`, name the box with
`aria-label`, or give it an `id` and point a `<label for>` elsewhere at it: `id`
becomes the native input's id. `aria-label`, `aria-labelledby`,
`aria-describedby` and `tabindex` go to the native input, which is the element
with the checkbox role.

The checkbox takes the props of the Zag checkbox machine: `defaultChecked` or
`checked` with `onCheckedChange` (each also takes `"indeterminate"`), `name`,
`value` (`"on"` by default), `form`, `required`, `disabled`, `readOnly` and
`invalid`. The native input carries the state, so a form submits `value` under
`name` while the box is checked, leaves out a disabled box, and a form reset
restores the first state. While indeterminate, the input's `indeterminate`
property is set.

`CheckboxGroup` takes `defaultValue`, or `value` with `onValueChange` (called
with the new `string[]`), and `name`, `disabled`, `readOnly`, `invalid` and
`maxSelectedValues`. A `Checkbox` inside is checked while its `value` is in the
list, and submits under the group's `name` unless it has its own. Once
`maxSelectedValues` are selected, the unchecked boxes are disabled.

## Public API

- `Checkbox`, `CheckboxProps`, `CheckboxLabel`, `CheckboxIndicator`,
  `checkboxVariants`
- `useCheckbox`, `UseCheckboxProps`, `CheckboxRootProvider`,
  `CheckboxRootProviderProps`, `useCheckboxContext`, `CheckboxContext`
- `CheckboxGroup`, `CheckboxGroupProps`, `CheckboxGroupProvider`,
  `CheckboxGroupProviderProps`, `useCheckboxGroup`, `UseCheckboxGroupProps`,
  `useCheckboxGroupContext`, `CheckboxGroupApi`

`useCheckbox(props)` runs a machine and returns its API as a store;
`CheckboxRootProvider value={api}` draws it. `useCheckboxContext()` returns the
API of the checkbox around the caller, and `CheckboxContext` hands it to a
function child. `useCheckboxGroup(props)` and `CheckboxGroupProvider` do the
same for a group. The slots are `checkbox`, `checkbox-control`,
`checkbox-indicator`, `checkbox-label` and `checkbox-group`.

## Changes from nov-14

- nov-14 wired labels and invalid state through Ark's `Field`. comp-lib has no
  Field component, so the checkbox has its own label part, `CheckboxLabel`, as
  Zag's checkbox anatomy does. `CheckboxLabel` is new.
- The machine's `aria-labelledby` on the native input is dropped: it points at
  the label part by id, which a native `<label for>` makes unneeded, and which
  dangles when no label part is drawn.
- Ark's hooks return accessors (`checkbox()`); here `useCheckbox`,
  `useCheckboxContext` and `useCheckboxGroup` return the state itself, read as
  `api.checked`. `CheckboxContext` calls its child with the API, not an
  accessor. `CheckboxGroup`'s `value` is a plain reactive prop.
- Zag marks a checked root with `data-state="checked"`, not Ark's
  `data-checked`. The root sets `data-checked` too, so nov-14's classes apply
  unchanged. The root also gets `data-focus-visible` and `data-invalid` classes,
  since the focused element is the hidden input, not the root.

## Layout

```text
src/
  index.ts            The whole public surface.
  checkbox.tsx        The machine, the context and the checkbox parts.
  checkbox-group.tsx  The group: its state, context and root.
tests/
  checkbox.browser.test.tsx  Labels, forms, indeterminate, reset, groups, in Chromium.
  structure.test.ts          No source file imports a Zag runtime.
```

## Limits

- No test loads the stylesheet, so nothing checks how the checkbox looks.

# zag-framework-adapter-select

A select for Solid 2, as parts: one value or several, from a list that opens
below a trigger. It is `@zag-js/select` run through `createZag`, with
`createPresence` keeping the list mounted while it animates out. Both come from
`@ryangreenup/zag-framework-adapter-lib`. The parts and their classes follow
nov-14's `ui-select`, which ran the same machine through Ark UI.

```tsx
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-select";
import { For } from "solid-js";

const fruits = createListCollection({
  items: [
    { label: "Apple", value: "apple" },
    { label: "Banana", value: "banana" },
    { disabled: true, label: "Cherry", value: "cherry" },
  ],
});

<Select collection={fruits} name="fruit">
  <SelectTrigger aria-label="Fruit" showClear>
    <SelectValue placeholder="Choose fruit" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup heading="Fruit">
      <For each={fruits.items}>
        {(fruit) => <SelectItem item={fruit}>{fruit.label}</SelectItem>}
      </For>
    </SelectGroup>
  </SelectContent>
</Select>;
```

`createListCollection` builds the items. Items are strings, or objects with
`label`, `value` and `disabled`; its `itemToString`, `itemToValue` and
`isItemDisabled` options read other shapes. Each `SelectItem` takes its item.

`Select` takes the props of the Zag select machine, among them `multiple`,
`disabled`, `defaultValue`, `value` with `onValueChange`, `open` with
`onOpenChange`, `positioning` and `name`. Values are arrays, even with one item.
It renders a hidden native select, so a form submits the value under `name`. The
list is mounted when it first opens and unmounted when it closes; set
`lazyMount` or `unmountOnExit` to false to change that.

`SelectTrigger` sits in a control row. `showClear` adds a clear button beside
it, not inside it, since a button may not hold another. Its sizes are `sm` and
`md` (the default; `default` is another name for it). Name it with `aria-label`,
or put a `SelectLabel` in the `Select`, which names the trigger and the list
both. `SelectValue` shows the selected labels, or its `placeholder`.

`SelectContent` includes its portal and positioner. `SelectGroup` takes a
`heading`, or use `SelectGroupLabel` inside it. `SelectEmpty` shows its children
only while the collection has no items. `SelectSeparator` is the adapter's
`Separator`.

`useSelect()` returns the machine's API, to read `value` or `selectedItems` or
to build a part of your own. `SelectContext` hands the same API to a function
child.

## Changes from nov-14

- `createListCollection` is exported here: it was Ark's. It is Zag's
  `collection` under Ark's name.
- `useSelect()` returns the API store; read `useSelect().value`, not
  `useSelect()().value`.
- `SelectEmpty` shows when the collection is empty. nov-14 read Zag's `empty`,
  which is true when nothing is selected.
- The list is a `select-list` element inside `select-content`. Zag's newer
  select gives the list, not the content, the `listbox` role.
- `SelectLabel` is new. The trigger drops the machine's `aria-labelledby` when
  you give it an `aria-label`, so it never points at a label that is absent.
- Parts take no `asChild`: render your own element from `useSelect()` instead.

## Layout

```text
src/
  index.ts           The whole public surface.
  select.tsx         The machine, the context, the root, the trigger and value.
  select-content.tsx The list, groups, items, the separator and the empty state.
tests/
  select.browser.test.tsx  Selecting, the form value, clearing, multiple, disabled, empty, the label, in Chromium.
  structure.test.ts        No source file imports a Zag runtime.
```

## Limits

- No scroll arrows and no `alignItemWithTrigger` styling are provided.
- No test loads the stylesheet, so nothing checks how the select looks.

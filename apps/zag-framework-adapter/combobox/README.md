# zag-framework-adapter-combobox

A combobox for Solid 2, as parts: a text input that filters a list of options,
for single or multiple selection. It is `@zag-js/combobox` run through
`createZag`, with `createPresence` keeping the popup mounted while it animates
out. Both come from `@ryangreenup/zag-framework-adapter-lib`. The parts, their
`data-slot` names and their classes follow nov-14's `ui-combobox`, which ran the
same machine through Ark UI. `SearchableList` adds an always-open list of many
options, virtualized with TanStack Virtual.

```tsx
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-combobox";
import { For } from "solid-js";

const frameworks = createListCollection({ items: ["Solid", "React", "Vue"] });

<Combobox collection={frameworks} name="framework">
  <ComboboxLabel>Framework</ComboboxLabel>
  <ComboboxInput placeholder="Choose a framework" showClear />
  <ComboboxContent>
    <ComboboxList>
      <For each={frameworks.items}>
        {(item) => <ComboboxItem item={item}>{item}</ComboboxItem>}
      </For>
    </ComboboxList>
  </ComboboxContent>
</Combobox>;
```

`Combobox` takes the props of the Zag combobox machine, among them `collection`,
`value` or `defaultValue` with `onValueChange`, `multiple`, `disabled`,
`inputBehavior`, `positioning` and `onInputValueChange`, plus div props for its
root. The list opens on a click in the input unless `openOnClick` is false.
`lazyMount` and `unmountOnExit` (both true by default) keep the popup out of the
DOM while it is closed.

Filtering is yours: build a new collection from the text in
`onInputValueChange`. `createListCollection` is Zag's `collection`, exported
under Ark UI's name, so callers need no `@zag-js/*` import. The input submits
its text under `name`; keep the selected values in your own state if the form
needs them.

- `useCombobox` runs the machine and returns an accessor of its API;
  `ComboboxRootProvider value={...}` renders it. Use them to drive the combobox
  from outside (`api().setValue`, `api().setOpen`).
- `useComboboxContext` returns an accessor of the API inside a combobox, and
  `ComboboxContext` hands it to a render function. `useComboboxItemContext` and
  `ComboboxItemContext` do the same for an option's state.
- `ComboboxInput` is the control, the styled input, the trigger and the clear
  button in one. It takes `size` (`sm`, `md`, `lg`), `showTrigger` (default
  true) and `showClear` (default false); its children go at the start of the
  input group. `ComboboxControl`, `ComboboxFieldInput`, `ComboboxTrigger` and
  `ComboboxClear` build a control of your own. The trigger and the clear button
  take `render` to draw another element in their place.
- `ComboboxContent` includes its portal and `ComboboxPositioner`. Inside it go
  `ComboboxList`, `ComboboxItem` (`showIndicator`, default true; `persistFocus`,
  default true), `ComboboxItemText`, `ComboboxGroup` (`heading`),
  `ComboboxGroupLabel`, `ComboboxSeparator` and `ComboboxEmpty`, which shows "No
  results found." while the collection is empty.
- `ComboboxChips` and `ComboboxChip` (`onRemove`, `showRemove`) show a multiple
  selection.
- `SearchableList` takes `items`, `itemToString`, `itemToValue`,
  `isItemDisabled`, a row renderer as `children`, the selection props, and
  `highlightedValue` with `onHighlightChange` to own the cursor.
  `selectionFollowsCursor` selects the option under the cursor. Rows are
  `itemHeight` pixels high (32) in a list `listHeight` pixels high (288). The
  search starts empty, also when a `value` is already selected.

## Differences from nov-14

- `useComboboxContext` and `useCombobox` return an accessor of the API, as Ark
  UI's did, but the API is the adapter's store: read `api().open`, do not
  destructure it.
- `ComboboxInput` keeps a caller's `disabled`: the machine's `disabled: false`
  no longer replaces it. The clear button inside it is named "Clear"; elsewhere
  `ComboboxClear` keeps the machine's "Clear value".
- The trigger inside `ComboboxInput` has `data-slot="combobox-trigger"`. In
  nov-14 the input group button's slot replaced it.
- `ComboboxItemText`, `ComboboxItemIndicator` and the detail types
  (`ComboboxValueChangeDetails` and the rest) are exported, since there is no
  Ark package to import them from.
- `SearchableList` uses TanStack Virtual in place of Ark's `ListVirtualizer`.
  The scroll layout of its rows is inline style, so it works without the
  stylesheet.

## Layout

```text
src/
  index.ts                  The whole public surface.
  combobox-root.tsx         The machine, the presence, the context, the roots.
  combobox.tsx              The label, the control, the input and its buttons.
  combobox-popup.tsx        The positioner and the content box.
  combobox-items.tsx        The list, options, groups, separator, empty message.
  combobox-chips.tsx        The chips of a multiple selection.
  searchable-list.tsx       SearchableList: filtering and the machine's props.
  searchable-list-parts.tsx Its search bar, listbox, virtual rows and cursor.
tests/
  combobox.browser.test.tsx  Opening, selecting, clearing, filtering, a disabled
                             field, useCombobox, and the searchable list, in
                             Chromium.
  structure.test.ts          No source file imports a Zag runtime.
```

## Limits

- Ark UI gave every part a `render` prop. Here only the trigger and the clear
  button take one; other parts always render their own element.
- `ComboboxGroupLabel` must be inside a `ComboboxGroup`, which gives it the id
  it labels.
- `SearchableList` does not measure its rows: a row's content must fit
  `itemHeight`.
- No test loads the stylesheet, so nothing checks how the combobox looks.

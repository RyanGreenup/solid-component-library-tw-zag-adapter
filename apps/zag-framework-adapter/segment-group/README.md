# zag-framework-adapter-segment-group

A segmented control for Solid 2: one choice from a row or column of segments,
with an indicator that slides under the checked one. There is no
`@zag-js/segment-group` at this Zag version; Ark UI's `SegmentGroup` runs the
radio group machine, and so does this package: `@zag-js/radio-group` through
`createZag` from `@ryangreenup/zag-framework-adapter-lib`. The parts and their
classes follow nov-14's `ui-segment-group`.

```tsx
import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "@ryangreenup/zag-framework-adapter-segment-group";

const [view, setView] = createSignal("flame");

<SegmentGroup
  aria-label="Flame graph view"
  class="w-fit rounded-lg p-1"
  onValueChange={(details) => setView(details.value ?? "flame")}
  value={view()}
>
  <SegmentGroupItem class="px-3 py-1.5" value="table">
    <SegmentGroupItemText>Top table</SegmentGroupItemText>
  </SegmentGroupItem>
  <SegmentGroupItem class="px-3 py-1.5" value="flame">
    <SegmentGroupItemText>Flame graph</SegmentGroupItemText>
  </SegmentGroupItem>
  <SegmentGroupItem class="px-3 py-1.5" value="both">
    <SegmentGroupItemText>Both</SegmentGroupItemText>
  </SegmentGroupItem>
</SegmentGroup>;
```

`SegmentGroup` takes the props of the Zag radio group machine: `defaultValue`,
or `value` with `onValueChange` (called with `{ value }`), `name`, `form`,
`disabled`, `readOnly`, `required`, `invalid` and `orientation` (`"horizontal"`
by default). `variant="underline"` draws a line under the checked segment
instead of a filled box. Name the group with `aria-label` or `aria-labelledby`;
it has the `radiogroup` role. It draws its indicator itself.

Each `SegmentGroupItem` is a `<label>` over a visually hidden native radio, so
the arrow keys move the choice (skipping disabled segments) and a form submits
the checked `value` under `name`. Pass `disabled` to disable one segment.
`SegmentGroupItemText` names it; for an icon-only segment, set the item's
`aria-label` instead, which names its radio. The checked item has `data-checked`
and `data-state="checked"`.

## Public API

- `SegmentGroup`, `SegmentGroupProps`, `SegmentGroupVariant`
- `SegmentGroupItem`, `SegmentGroupItemProps`, `SegmentGroupItemText`
- `SegmentGroupIndicator`, `useSegmentGroup` (the machine's API, inside a group)

The slots are `segment-group`, `segment-group-indicator`, `segment-group-item`
and `segment-group-item-text`.

## Changes from nov-14

- Ark's segment group machine is the radio group machine, so the API is the
  same; the indicator classes also turn off the transition on `data-instant`,
  which the machine sets when it snaps the indicator after a resize.
- `useSegmentGroup` returns the API itself, read as `api.value`, not Ark's
  accessor.
- There is no label part. The machine points the group's `aria-labelledby` at
  one; an empty reference replaces it, as nov-14 did, so `aria-label` names the
  group.

## Layout

```text
src/
  index.ts           The whole public surface.
  segment-group.tsx  The machine, the contexts and the parts.
tests/
  segment-group.browser.test.tsx  Naming, forms, arrow keys, control, the indicator, in Chromium.
  structure.test.ts               No source file imports a Zag runtime.
```

## Limits

- No test loads the stylesheet, so nothing checks how the group looks.

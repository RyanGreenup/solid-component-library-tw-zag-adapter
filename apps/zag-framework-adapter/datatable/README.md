# @ryangreenup/zag-framework-adapter-datatable

Virtualized data table for SolidJS on TanStack Table and TanStack Virtual. It
sorts from the column headers, searches all columns with a fuzzy search, filters
each column from a popover, downloads the visible rows as CSV and moves through
rows with the keyboard. Only the rows in view are in the DOM, so it stays fast
with tens of thousands of rows.

Its filter popovers, search box, buttons and number inputs are the adapter's own
components (`popover`, `input`, `button` and `number-input` beside it), so every
machine in it runs through `createZag`.

```tsx
import type { ColumnDef } from "@ryangreenup/zag-framework-adapter-datatable";

import { Datatable } from "@ryangreenup/zag-framework-adapter-datatable";

interface Person {
  age: number;
  city: string;
  name: string;
}

const columns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", meta: { filterVariant: "text" } },
  { accessorKey: "city", header: "City" },
  { accessorKey: "age", header: "Age", meta: { filterVariant: "range" } },
];

<Datatable columns={columns} data={people} height="32rem" />;
```

The table needs a bounded height, or it renders every row. Set `height`, or
bound the root with `class` (for example `min-h-0 flex-1` inside a flex column).

## Styling

The look comes from the design system: token classes (`bg-muted`,
`border-border`, `text-muted-foreground` and so on) and the themed button,
input, popover and number-input packages of the adapter. A change of theme
restyles the table with no further work. There is no stylesheet to import.

Each part has a `data-slot` (`datatable`, `datatable-toolbar`,
`datatable-search`, `datatable-scroll`, `datatable-table`, `datatable-header`,
`datatable-head`, `datatable-sort`, `datatable-filter-trigger`,
`datatable-filter-content`, `datatable-body`, `datatable-row`, `datatable-cell`,
`datatable-footer`). Rows carry `data-current` (the keyboard cursor),
`data-selected` and `data-index`; header cells carry `data-filtered` and
`aria-sort`. `getRowClassName` adds classes to single rows.

The filter popover is portaled to the document body, so it is not a descendant
of the table root.

The consuming app must let Tailwind scan this package, and the components it
uses, for class names. The Storybook app (`apps/storybook/web`) does this with
`@source` lines in its stylesheet.

## Columns

Columns are TanStack `ColumnDef`s. The package adds these `meta` fields:

| Field                          | Purpose                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `filterVariant`                | `"checklist"` (default), `"text"` or `"range"`: which filter the popover shows.                                 |
| `rangeDefaultsToFacetedMinMax` | When true (default), a range filter fills its missing bounds from the smallest and largest value in the column. |
| `cssWidth`                     | An exact CSS width. The column grows from it and does not shrink below it.                                      |
| `sizeToHeader`                 | Size the column to its header text.                                                                             |

The TanStack `size` of a column is its flex-grow rate: a column with `size: 300`
takes three times the spare room of one with `size: 100`.

## Search provider

The global search runs through a provider, so the engine can change.

```tsx
import {
  Datatable,
  fuseSearch,
  fuzzysortSearch,
} from "@ryangreenup/zag-framework-adapter-datatable";

// Default: fuse.js. It accepts typing mistakes.
<Datatable columns={columns} data={people} />;

// fuse.js with your own options
const strict = fuseSearch({ threshold: 0.2 });
<Datatable columns={columns} data={people} searchProvider={strict} />;

// fuzzysort: letters in order, fast on large tables
const quick = fuzzysortSearch();
<Datatable columns={columns} data={people} searchProvider={quick} />;
```

A provider is a function. It gets every row once (`{ rowId, text }`, where
`text` is all values of the row in one string) and returns the function that
answers a query with the ids of the matching rows:

```ts
import type { SearchProvider } from "@ryangreenup/zag-framework-adapter-datatable";

const exact: SearchProvider = (rows) => (query) =>
  rows
    .filter((row) => row.text.toLowerCase().includes(query.toLowerCase()))
    .map((row) => row.rowId);
```

Create the provider once, outside the component or in a memo. A new function on
each render rebuilds the index each time.

## Keyboard

With `enableKeyboardNavigation` (default) the table is a focusable grid. The
default keymap is: arrow keys, Page Up, Page Down, Home and End move the cursor;
Enter and Space select the row; Escape clears the cursor. Pass `keymap` to
replace it; the keys are descriptors such as `"j"` or `"Ctrl+Shift+A"` and the
values are the names in `DATATABLE_ACTIONS`.

`onCurrentRowChange` follows the cursor and `onRowSelect` the selection. With
`selectionFollowsCurrent`, a row is selected as soon as the cursor reaches it.

## Origin

Vendored from `@rs/ui-datatable` in the nov-14 component library. The table code
is unchanged; what differs is what it is built from:

- Ark UI is gone. The column filter popover is the adapter's `Popover`, and the
  range filter's inputs are its `NumberInput` (on `@zag-js/popover` and
  `@zag-js/number-input` through `createZag`). nov-14 ran the same machines
  through a patched, locally built Ark.
- The range filter draws its compact control (stacked chevrons at the end of the
  input) from `useNumberInput()`, where Ark had `NumberInput.Control`.
- TanStack comes through `@ryangreenup/tanstack-solid` (`packages/`).
- The package exports its source and has no build step, like the other adapter
  packages.

nov-14 had adapted it from the vendored `virtualized-datatable` of the skybus
timetable viewer. Differences from that copy:

- The component is `Datatable` (was `VirtualizedDatatable`).
- It is styled by the design system. The `rs-datatable-*` class hooks are gone;
  use the `data-slot` attributes.
- The search engine is the `searchProvider` prop.
- The CSV export writes a date in ISO form and an object as JSON.

## Scripts

- `pnpm run test`: run the browser tests with Vitest
- `pnpm run check-types`: check TypeScript
- `pnpm run lint`: run type-aware linting and check formatting

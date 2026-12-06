# zag-framework-adapter-table

A static table for Solid 2: native table elements styled with the tokens of
`@ryangreenup/design-system`. It has no machine. For sorting, search, filters or
thousands of rows, use the datatable instead.

```tsx
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ryangreenup/zag-framework-adapter-table";

<Table>
  <TableCaption>Elements by kind</TableCaption>
  <TableHeader>
    <TableRow>
      <TableHead scope="col">Kind</TableHead>
      <TableHead scope="col">Count</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>package</TableCell>
      <TableCell>5</TableCell>
    </TableRow>
  </TableBody>
</Table>;
```

Each part takes the props of its native element and merges `class` with its own
classes by `cn`, so a utility you pass replaces the one it conflicts with.

- `Table` wraps the `<table>` in a box that scrolls sideways when the table is
  wider than its place; `containerClass` goes on that box.
- `TableHeader`, `TableBody` and `TableFooter` are the row groups.
- `TableRow` shows a hover colour; `data-state="selected"` marks it selected.
- `TableHead` and `TableCell` do not wrap their text. Pass `whitespace-normal`
  to wrap it.
- `TableCaption` names the table and sits under it; pass `caption-top` to move
  it above.

The slots are `table-container`, `table`, `table-header`, `table-body`,
`table-footer`, `table-row`, `table-head`, `table-cell` and `table-caption`.

The parts and their classes follow shadcn/ui's table.

## Styles

The package ships no stylesheet. Import Tailwind and
`@ryangreenup/design-system`, and add this package's `src` to Tailwind's scan
with `@source`.

## Layout

```text
src/
  index.ts   The whole public surface.
  table.tsx  The table and its parts.
tests/
  table.test.tsx  Roles, slots and class merging, in Chromium.
```

## Limits

- No test loads the stylesheet, so nothing checks how the table looks.

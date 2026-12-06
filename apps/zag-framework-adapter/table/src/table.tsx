/**
 * The design system's static table: native table elements with the token
 * classes. It has no machine, and it does not sort, filter or virtualize; the
 * datatable does.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

interface TableProps extends ComponentProps<"table"> {
  /** Class names for the scrolling box around the table. */
  containerClass?: string | undefined;
}

type TableHeaderProps = ComponentProps<"thead">;
type TableBodyProps = ComponentProps<"tbody">;
type TableFooterProps = ComponentProps<"tfoot">;
type TableRowProps = ComponentProps<"tr">;
type TableHeadProps = ComponentProps<"th">;
type TableCellProps = ComponentProps<"td">;
type TableCaptionProps = ComponentProps<"caption">;

/**
 * A table in a box that scrolls sideways when the table is wider than its
 * place. Themes find the parts by `data-slot`.
 *
 * @param props - Table props, and `containerClass` for the scrolling box.
 * @returns The table.
 */
const Table = (props: TableProps): JSX.Element => {
  const rest = omit(props, "class", "containerClass");
  return (
    <div
      class={cn("relative w-full overflow-x-auto", props.containerClass)}
      data-slot="table-container"
    >
      <table
        class={cn("w-full caption-bottom text-sm", props.class)}
        data-slot="table"
        {...rest}
      />
    </div>
  );
};

/**
 * The header row group.
 *
 * @param props - `thead` props.
 * @returns The header.
 */
const TableHeader = (props: TableHeaderProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <thead
      class={cn("[&_tr]:border-b", props.class)}
      data-slot="table-header"
      {...rest}
    />
  );
};

/**
 * The body row group. Its last row has no line under it.
 *
 * @param props - `tbody` props.
 * @returns The body.
 */
const TableBody = (props: TableBodyProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <tbody
      class={cn("[&_tr:last-child]:border-0", props.class)}
      data-slot="table-body"
      {...rest}
    />
  );
};

/**
 * The footer row group, for totals.
 *
 * @param props - `tfoot` props.
 * @returns The footer.
 */
const TableFooter = (props: TableFooterProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <tfoot
      class={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        props.class,
      )}
      data-slot="table-footer"
      {...rest}
    />
  );
};

/**
 * A row. Set `data-state="selected"` to mark it selected.
 *
 * @param props - `tr` props.
 * @returns The row.
 */
const TableRow = (props: TableRowProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <tr
      class={cn(
        "border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
        props.class,
      )}
      data-slot="table-row"
      {...rest}
    />
  );
};

/**
 * A header cell. Give it `scope`.
 *
 * @param props - `th` props.
 * @returns The header cell.
 */
const TableHead = (props: TableHeadProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <th
      class={cn(
        "h-10 px-2 text-start align-middle font-medium whitespace-nowrap text-foreground",
        props.class,
      )}
      data-slot="table-head"
      {...rest}
    />
  );
};

/**
 * A data cell.
 *
 * @param props - `td` props.
 * @returns The cell.
 */
const TableCell = (props: TableCellProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <td
      class={cn("p-2 align-middle whitespace-nowrap", props.class)}
      data-slot="table-cell"
      {...rest}
    />
  );
};

/**
 * The caption, which names the table. It sits under the table unless a
 * class such as `caption-top` moves it.
 *
 * @param props - `caption` props.
 * @returns The caption.
 */
const TableCaption = (props: TableCaptionProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <caption
      class={cn("mt-4 text-sm text-muted-foreground", props.class)}
      data-slot="table-caption"
      {...rest}
    />
  );
};

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
export type {
  TableBodyProps,
  TableCaptionProps,
  TableCellProps,
  TableFooterProps,
  TableHeadProps,
  TableHeaderProps,
  TableProps,
  TableRowProps,
};

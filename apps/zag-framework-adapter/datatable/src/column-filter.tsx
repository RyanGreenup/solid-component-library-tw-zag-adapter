import type { JSX } from "@solidjs/web";

import ListFilterIcon from "@lucide/solid/icons/list-filter";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ryangreenup/zag-framework-adapter-popover";
import { createSignal } from "solid-js";

import type { Column, RowData } from "./features";
import type { FilterVariant } from "./meta";

import { columnLabel, presence } from "./attrs";
import { ColumnFilterBody } from "./column-filter-body";

interface ColumnFilterProps<T extends RowData> {
  column: Column<T>;
}

/**
 * Filter button of a column header, with the filter in a popover.
 *
 * The popover content is portaled to the document body, so it is not a
 * descendant of the table root.
 */
function ColumnFilter<T extends RowData>(
  props: ColumnFilterProps<T>,
): JSX.Element {
  const [isOpen, setIsOpen] = createSignal(false);
  const variant = (): FilterVariant =>
    props.column.columnDef.meta?.filterVariant ?? "checklist";
  const label = (): string => `Filter ${columnLabel(props.column)}`;

  return (
    <Popover
      modal={false}
      open={isOpen()}
      positioning={{ placement: "bottom-end" }}
      onOpenChange={(details) => {
        setIsOpen(details.open);
      }}
    >
      <PopoverTrigger
        render={(triggerProps) => (
          <Button
            {...triggerProps()}
            aria-label={label()}
            class="text-muted-foreground data-filtered:text-primary me-1 shrink-0"
            data-filtered={presence(
              props.column.getFilterValue() !== undefined,
            )}
            data-slot="datatable-filter-trigger"
            size="icon-xs"
            title="Filter column"
            variant="ghost"
          >
            <ListFilterIcon aria-hidden="true" />
          </Button>
        )}
      />
      <PopoverContent
        aria-label={label()}
        class="w-64"
        data-slot="datatable-filter-content"
        data-variant={variant()}
      >
        <ColumnFilterBody
          column={props.column}
          variant={variant()}
          onDone={() => {
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export { ColumnFilter };

import type { Component } from "solid-js";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ryangreenup/zag-framework-adapter-table";
import { cn } from "cn";
import { createMemo, For } from "solid-js";

import type { KindCount } from "./query";
import type { LayoutedModel } from "./types";

import { countByKind } from "./query";

/** Props for {@link ModelSummary}. */
interface ModelSummaryProps {
  model: LayoutedModel;
  /** Class names for the outer element. */
  class?: string;
}

interface KindTableProps {
  caption: string;
  rows: readonly KindCount[];
}

const KindTable: Component<KindTableProps> = (props) => (
  <Table>
    <TableCaption class="mt-0 mb-1 caption-top text-start font-semibold text-foreground">
      {props.caption}
    </TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead scope="col">Kind</TableHead>
        <TableHead class="text-end" scope="col">
          Count
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <For each={props.rows}>
        {(row) => (
          <TableRow>
            <TableCell>
              <code class="font-mono text-xs">{row.kind}</code>
            </TableCell>
            <TableCell class="text-end tabular-nums">{row.count}</TableCell>
          </TableRow>
        )}
      </For>
    </TableBody>
  </Table>
);

/**
 * Tabulates a model's elements and relationships by kind.
 * @param props - The model to count.
 * @returns Two tables, one for elements and one for relationships.
 */
const ModelSummary: Component<ModelSummaryProps> = (props) => {
  const elements = createMemo(() => countByKind(props.model.elements()));
  const relationships = createMemo(() =>
    countByKind(props.model.relationships()),
  );
  return (
    <div
      class={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] items-start gap-4 text-foreground",
        props.class,
      )}
      data-slot="likec4-summary"
    >
      <KindTable caption="Elements by kind" rows={elements()} />
      <KindTable caption="Relationships by kind" rows={relationships()} />
    </div>
  );
};

export { ModelSummary };
export type { ModelSummaryProps };

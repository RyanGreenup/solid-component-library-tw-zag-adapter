/** The static table of `@ryangreenup/zag-framework-adapter-table`. */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Badge } from "@ryangreenup/zag-framework-adapter-badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@ryangreenup/zag-framework-adapter-table";
import { For } from "solid-js";
import { expect, within } from "storybook/test";

const INVOICES = [
  { amount: 250, id: "INV001", method: "Credit card", status: "Paid" },
  { amount: 150, id: "INV002", method: "PayPal", status: "Pending" },
  { amount: 350, id: "INV003", method: "Bank transfer", status: "Unpaid" },
  { amount: 450, id: "INV004", method: "Credit card", status: "Paid" },
] as const;

const COLUMN_COUNT = 4;
const TOTAL = INVOICES.reduce((sum, invoice) => sum + invoice.amount, 0);

const formatDollars = (value: number): string => `$${value.toFixed(2)}`;

const InvoiceRows = (props: { selected?: string }): JSX.Element => (
  <For each={INVOICES}>
    {(invoice) => (
      <TableRow
        data-state={invoice.id === props.selected ? "selected" : undefined}
      >
        <TableCell class="font-medium">{invoice.id}</TableCell>
        <TableCell>
          <Badge variant={invoice.status === "Paid" ? "success" : "outline"}>
            {invoice.status}
          </Badge>
        </TableCell>
        <TableCell>{invoice.method}</TableCell>
        <TableCell class="text-end tabular-nums">
          {formatDollars(invoice.amount)}
        </TableCell>
      </TableRow>
    )}
  </For>
);

const InvoiceHeader = (): JSX.Element => (
  <TableHeader>
    <TableRow>
      <TableHead scope="col">Invoice</TableHead>
      <TableHead scope="col">Status</TableHead>
      <TableHead scope="col">Method</TableHead>
      <TableHead class="text-end" scope="col">
        Amount
      </TableHead>
    </TableRow>
  </TableHeader>
);

const meta = {
  title: "Components/Table",
  component: Table,
  parameters: { layout: "padded" },
  args: { containerClass: "max-w-2xl" },
} satisfies Meta<typeof Table>;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Table {...args}>
      <TableCaption>Recent invoices</TableCaption>
      <InvoiceHeader />
      <TableBody>
        <InvoiceRows />
      </TableBody>
    </Table>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("table", { name: "Recent invoices" }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("columnheader")).toHaveLength(
      COLUMN_COUNT,
    );
  },
};

/** A footer row holds the total. */
export const WithFooter: Story = {
  render: (args) => (
    <Table {...args}>
      <InvoiceHeader />
      <TableBody>
        <InvoiceRows />
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colspan={3}>Total</TableCell>
          <TableCell class="text-end tabular-nums">
            {formatDollars(TOTAL)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

/** `caption-top` moves the caption above the table. */
export const CaptionTop: Story = {
  render: (args) => (
    <Table {...args}>
      <TableCaption class="mt-0 mb-2 caption-top text-start">
        Recent invoices
      </TableCaption>
      <InvoiceHeader />
      <TableBody>
        <InvoiceRows />
      </TableBody>
    </Table>
  ),
};

/** `data-state="selected"` marks a row. */
export const SelectedRow: Story = {
  render: (args) => (
    <Table {...args}>
      <InvoiceHeader />
      <TableBody>
        <InvoiceRows selected="INV002" />
      </TableBody>
    </Table>
  ),
};

export default meta;

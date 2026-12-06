import { cleanup, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("table", () => {
  afterEach(cleanup);

  it("renders native table parts that the caption names", () => {
    const screen = render(() => (
      <Table>
        <TableCaption>Invoices</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Invoice</TableHead>
            <TableHead scope="col">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>INV001</TableCell>
            <TableCell>$250.00</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell>$250.00</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    ));
    const table = screen.getByRole("table", { name: "Invoices" });

    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("cell", { name: "INV001" }).dataset["slot"]).toBe(
      "table-cell",
    );
    expect(table.parentElement?.dataset["slot"]).toBe("table-container");
  });

  it("merges a caller's classes and passes other props through", () => {
    const screen = render(() => (
      <Table class="text-base" containerClass="max-w-sm">
        <TableBody>
          <TableRow data-state="selected">
            <TableCell class="whitespace-normal" colspan={2}>
              Wrapped
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ));
    const table = screen.getByRole("table");
    const cell = screen.getByRole("cell", { name: "Wrapped" });

    // `cn` drops the part's own class where the caller's conflicts with it.
    expect(
      ["text-base", "text-sm"].map((name) => table.classList.contains(name)),
    ).toStrictEqual([true, false]);
    expect(table.parentElement?.classList.contains("max-w-sm")).toBe(true);
    expect(
      ["whitespace-normal", "whitespace-nowrap"].map((name) =>
        cell.classList.contains(name),
      ),
    ).toStrictEqual([true, false]);
    expect(cell.getAttribute("colspan")).toBe("2");
    expect(screen.getByRole("row").dataset["state"]).toBe("selected");
  });
});

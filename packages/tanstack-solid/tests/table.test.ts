import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  flush,
} from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SolidTable, SortingState } from "../src/table";

import {
  createSortedRowModel,
  createTable,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
} from "../src/table";

vi.setConfig({ testTimeout: 5000 });

interface Fruit {
  name: string;
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text },
});
const COLUMNS = [{ accessorKey: "name" as const, sortFn: "text" as const }];
const FRUIT: Fruit[] = [{ name: "pear" }, { name: "apple" }, { name: "fig" }];
const ASCENDING: SortingState = [{ desc: false, id: "name" }];
const DESCENDING: SortingState = [{ desc: true, id: "name" }];

type FruitTable = SolidTable<typeof features, Fruit>;

const disposers: (() => void)[] = [];

// Runs the setup under an owner that the test disposes when it ends
const inRoot = <T>(setup: () => T): T =>
  createRoot((dispose) => {
    disposers.push(dispose);
    return setup();
  });

const createFruitTable = (
  options: { data?: () => Fruit[]; sorting?: () => SortingState } = {},
): FruitTable =>
  createTable({
    columns: COLUMNS,
    get data() {
      return options.data?.() ?? FRUIT;
    },
    features,
    ...(options.sorting === undefined
      ? {}
      : {
          state: {
            get sorting() {
              return options.sorting?.() ?? [];
            },
          },
        }),
  });

const names = (table: FruitTable): string[] =>
  table.getRowModel().rows.map((row) => row.original.name);

const subscribeToSorting = (table: FruitTable): SortingState[] => {
  const seen: SortingState[] = [];
  table.atoms.sorting.subscribe((sorting) => {
    seen.push(sorting);
  });
  flush();
  return seen;
};

describe("createTable", () => {
  afterEach(() => {
    for (const dispose of disposers.splice(0)) {
      dispose();
    }
  });

  describe("reading state after a write", () => {
    it("returns the new state before the next flush", () => {
      const table = inRoot(createFruitTable);

      table.setSorting(ASCENDING);

      expect(table.store.state.sorting).toStrictEqual(ASCENDING);
      expect(names(table)).toStrictEqual(["apple", "fig", "pear"]);
    });

    it("returns the new state inside the owner that created the table", () => {
      const sorting = inRoot(() => {
        const table = createFruitTable();
        table.setSorting(ASCENDING);
        return table.store.state.sorting;
      });

      expect(sorting).toStrictEqual(ASCENDING);
    });

    it("returns the new state inside an effect callback", () => {
      const seen: SortingState[] = [];
      inRoot(() => {
        const table = createFruitTable();
        createEffect(
          () => true,
          () => {
            table.setSorting(DESCENDING);
            seen.push(table.store.state.sorting);
          },
        );
      });
      flush();

      expect(seen).toStrictEqual([DESCENDING]);
    });

    it("keeps the same snapshot object while the state is unchanged", () => {
      const table = inRoot(createFruitTable);

      expect(table.store.state).toBe(table.store.state);
    });
  });

  describe("tracked reads", () => {
    it("rerun when the table state changes", () => {
      const orders: string[][] = [];
      const table = inRoot(() => {
        const created = createFruitTable();
        createEffect(
          () => names(created),
          (order) => {
            orders.push(order);
          },
        );
        return created;
      });
      flush();

      table.setSorting(ASCENDING);
      flush();

      expect(orders).toStrictEqual([
        ["pear", "apple", "fig"],
        ["apple", "fig", "pear"],
      ]);
    });

    it("rerun when an option getter changes", () => {
      const [data, setData] = createSignal(FRUIT);
      const table = inRoot(() => createFruitTable({ data }));
      const rowCount = inRoot(() =>
        createMemo(() => table.getRowModel().rows.length),
      );

      expect(rowCount()).toBe(3);

      setData([{ name: "kiwi" }]);
      flush();

      expect(rowCount()).toBe(1);
    });

    it("do not rerun for a write of an equal value", () => {
      let runs = 0;
      const table = inRoot(() => {
        const created = createFruitTable();
        createEffect(
          () => created.atoms.sorting.get(),
          () => {
            runs += 1;
          },
        );
        return created;
      });
      flush();
      table.setSorting(ASCENDING);
      flush();

      table.setSorting(ASCENDING);
      flush();

      expect(runs).toBe(2);
    });
  });

  describe("controlled state", () => {
    it("follows the signal that owns it", () => {
      const [sorting, setSorting] = createSignal<SortingState>([]);
      const table = inRoot(() => createFruitTable({ sorting }));

      setSorting(ASCENDING);
      flush();

      expect(table.store.state.sorting).toStrictEqual(ASCENDING);
      expect(table.baseAtoms.sorting.get()).toStrictEqual(ASCENDING);
      expect(names(table)).toStrictEqual(["apple", "fig", "pear"]);
    });

    it("is not changed by the table's own setter", () => {
      const table = inRoot(() =>
        createFruitTable({ sorting: () => ASCENDING }),
      );

      table.setSorting(DESCENDING);
      flush();

      expect(table.store.state.sorting).toStrictEqual(ASCENDING);
    });
  });

  describe("creating a table", () => {
    it("does not subscribe its caller to the options or the state", () => {
      const [data, setData] = createSignal(FRUIT);
      let creations = 0;
      const table = inRoot(() =>
        createMemo(() => {
          creations += 1;
          return createFruitTable({ data });
        }),
      )();

      setData([{ name: "kiwi" }]);
      table.setSorting(ASCENDING);
      flush();

      expect(creations).toBe(1);
    });
  });

  describe("store subscriptions", () => {
    it("report changes only, not the value at subscribe time", () => {
      const table = inRoot(createFruitTable);
      const seen = subscribeToSorting(table);

      expect(seen).toStrictEqual([]);

      table.setSorting(ASCENDING);
      flush();

      expect(seen).toStrictEqual([ASCENDING]);
    });

    it("accept an observer object", () => {
      const table = inRoot(createFruitTable);
      const seen: SortingState[] = [];
      table.atoms.sorting.subscribe({
        next: (sorting) => {
          seen.push(sorting);
        },
      });
      flush();

      table.setSorting(ASCENDING);
      flush();

      expect(seen).toStrictEqual([ASCENDING]);
    });

    it("stop after unsubscribe", () => {
      const table = inRoot(createFruitTable);
      const seen: SortingState[] = [];
      const subscription = table.atoms.sorting.subscribe((sorting) => {
        seen.push(sorting);
      });
      flush();

      subscription.unsubscribe();
      table.setSorting(ASCENDING);
      flush();

      expect(seen).toStrictEqual([]);
    });

    it("stop when the owner of the table is disposed", () => {
      const table = inRoot(createFruitTable);
      const seen = subscribeToSorting(table);

      disposers.pop()?.();
      table.setSorting(ASCENDING);
      flush();

      expect(seen).toStrictEqual([]);
    });
  });
});

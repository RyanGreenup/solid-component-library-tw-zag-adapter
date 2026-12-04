/**
 * The select in Chromium, ported from nov-14's `ui-select` tests: selecting,
 * the native form value and clearing, multiple selection with a disabled
 * option, a disabled select, and the empty state.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { For } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  createListCollection,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

const fruits = createListCollection({
  items: [
    { label: "Apple", value: "apple" },
    { label: "Banana", value: "banana" },
    { disabled: true, label: "Cherry", value: "cherry" },
  ],
});

/**
 * A fruit select with a group heading, a separator and a clear button.
 *
 * @param props - Whether it is disabled, and whether it takes many values.
 * @returns The select.
 */
const FruitSelect = (props: {
  disabled?: boolean;
  multiple?: boolean;
}): JSX.Element => (
  <Select
    collection={fruits}
    disabled={props.disabled}
    multiple={props.multiple}
    name="fruit"
  >
    <SelectTrigger aria-label="Fruit" showClear size="sm">
      <SelectValue placeholder="Choose fruit" />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup heading="Fruit">
        <For each={fruits.items}>
          {(fruit) => <SelectItem item={fruit}>{fruit.label}</SelectItem>}
        </For>
      </SelectGroup>
      <SelectSeparator />
    </SelectContent>
  </Select>
);

/**
 * The hidden native select the form submits.
 *
 * @param container - Where the select was rendered.
 * @returns The native select, or null.
 */
const nativeSelect = (container: HTMLElement): HTMLSelectElement => {
  const select = container.querySelector<HTMLSelectElement>(
    'select[name="fruit"]',
  );
  if (select === null) {
    throw new Error("The native select is not rendered");
  }
  return select;
};

describe("select", () => {
  afterEach(cleanup);

  it("opens, selects an option, updates the form value, and clears", async () => {
    const view = render(() => <FruitSelect />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    expect(screen.queryByRole("listbox")).toBeNull();

    trigger.click();
    await vi.waitFor(() => {
      expect(
        screen.getByRole("listbox").querySelector("[role=group]"),
      ).not.toBeNull();
    });
    screen.getByRole("option", { name: "Banana" }).click();
    await vi.waitFor(() => {
      expect({
        closed: screen.queryByRole("listbox") === null,
        placeholder: trigger.dataset["placeholder"],
        text: trigger.textContent?.trim(),
        value: nativeSelect(view.container).value,
      }).toStrictEqual({
        closed: true,
        placeholder: undefined,
        text: "Banana",
        value: "banana",
      });
    });
    screen.getByRole("button", { name: "Clear selected value(s)" }).click();
    await vi.waitFor(() => {
      expect({
        placeholder: trigger.dataset["placeholder"],
        text: trigger.textContent?.trim(),
        value: nativeSelect(view.container).value,
      }).toStrictEqual({ placeholder: "", text: "Choose fruit", value: "" });
    });
  });

  it("keeps multiple selections and exposes disabled options", async () => {
    const view = render(() => <FruitSelect multiple />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    trigger.click();
    const cherry = await screen.findByRole("option", { name: "Cherry" });
    cherry.click();

    expect({
      disabled: cherry.getAttribute("aria-disabled"),
      text: trigger.textContent?.trim(),
    }).toStrictEqual({ disabled: "true", text: "Choose fruit" });

    screen.getByRole("option", { name: "Apple" }).click();
    await vi.waitFor(() => {
      expect(
        screen
          .getByRole("option", { name: "Apple" })
          .getAttribute("aria-selected"),
      ).toBe("true");
    });
    screen.getByRole("option", { name: "Banana" }).click();
    await vi.waitFor(() => {
      expect(
        Array.from(
          nativeSelect(view.container).selectedOptions,
          (option) => option.value,
        ),
      ).toStrictEqual(["apple", "banana"]);
    });
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });

  it("does not open a disabled select", async () => {
    render(() => <FruitSelect disabled />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    expect(trigger.hasAttribute("disabled")).toBe(true);

    trigger.click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });

  it("shows empty collection content only when no items exist", async () => {
    const collection = createListCollection<string>({ items: [] });
    render(() => (
      <Select collection={collection}>
        <SelectTrigger aria-label="Empty">
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
        <SelectContent>
          <SelectEmpty>No options available</SelectEmpty>
        </SelectContent>
      </Select>
    ));
    screen.getByRole("combobox", { name: "Empty" }).click();
    await vi.waitFor(() => {
      expect(screen.getByText("No options available")).toBeDefined();
    });
  });

  it("hides the empty message while the collection has items", async () => {
    render(() => (
      <Select collection={fruits}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Choose fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectEmpty>No options available</SelectEmpty>
          <For each={fruits.items}>
            {(fruit) => <SelectItem item={fruit}>{fruit.label}</SelectItem>}
          </For>
        </SelectContent>
      </Select>
    ));
    screen.getByRole("combobox", { name: "Fruit" }).click();
    await screen.findByRole("option", { name: "Apple" });

    expect(screen.queryByText("No options available")).toBeNull();
  });

  it("names the trigger and the list by a visible label", async () => {
    render(() => (
      <Select collection={fruits}>
        <SelectLabel>Favourite fruit</SelectLabel>
        <SelectTrigger>
          <SelectValue placeholder="Choose fruit" />
        </SelectTrigger>
        <SelectContent>
          <For each={fruits.items}>
            {(fruit) => <SelectItem item={fruit}>{fruit.label}</SelectItem>}
          </For>
        </SelectContent>
      </Select>
    ));
    screen.getByRole("combobox", { name: "Favourite fruit" }).click();
    await vi.waitFor(() => {
      expect(
        screen.getByRole("listbox", { name: "Favourite fruit" }),
      ).toBeDefined();
    });
  });
});

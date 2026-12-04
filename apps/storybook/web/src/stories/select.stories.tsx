/** The select, ported from nov-14's showcase demos. */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-select";
import { For } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

const fruits = createListCollection({
  items: [
    { label: "Apple", value: "apple" },
    { label: "Banana", value: "banana" },
    { label: "Cherry", value: "cherry" },
    {
      disabled: true,
      label: "Dragon fruit (unavailable)",
      value: "dragon-fruit",
    },
  ],
});

/**
 * Every fruit, as items.
 *
 * @returns The items.
 */
const FruitItems = (): JSX.Element => (
  <For each={fruits.items}>
    {(fruit) => <SelectItem item={fruit}>{fruit.label}</SelectItem>}
  </For>
);

const meta = {
  title: "Components/Select",
  parameters: { layout: "centered" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** One fruit, with a group heading and a clear button. */
export const Default: Story = {
  render: () => (
    <Select class="w-64" collection={fruits} name="fruit">
      <SelectTrigger aria-label="Fruit" class="w-full" showClear>
        <SelectValue placeholder="Choose fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup heading="Fruit">
          <FruitItems />
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("combobox", { name: "Fruit" });
    await userEvent.click(trigger);
    const page = within(document.body);
    await waitFor(async () => {
      await expect(page.getByRole("listbox")).toBeVisible();
    });

    await expect(
      page.getByRole("option", { name: "Dragon fruit (unavailable)" }),
    ).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(page.getByRole("option", { name: "Banana" }));
    await waitFor(async () => {
      await expect(page.queryByRole("listbox")).not.toBeInTheDocument();
    });
    await expect(trigger).toHaveTextContent("Banana");
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear selected value(s)" }),
    );
    await expect(trigger).toHaveTextContent("Choose fruit");
  },
};

/** Several fruits at once, starting with one. */
export const Multiple: Story = {
  render: () => (
    <Select class="w-72" collection={fruits} defaultValue={["apple"]} multiple>
      <SelectTrigger aria-label="Favorite fruit" class="w-full" showClear>
        <SelectValue placeholder="Choose favorites" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup heading="Fruit">
          <FruitItems />
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const trigger = within(canvasElement).getByRole("combobox", {
      name: "Favorite fruit",
    });
    await userEvent.click(trigger);
    const page = within(document.body);
    await userEvent.click(await page.findByRole("option", { name: "Cherry" }));
    await expect(trigger).toHaveTextContent("Apple, Cherry");
  },
};

/** The small trigger. */
export const Small: Story = {
  render: () => (
    <Select class="w-56" collection={fruits} defaultValue={["banana"]}>
      <SelectTrigger aria-label="Fruit" class="w-full" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <FruitItems />
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
};

/** A disabled select does not open. */
export const Disabled: Story = {
  render: () => (
    <Select class="w-64" collection={fruits} defaultValue={["apple"]} disabled>
      <SelectTrigger aria-label="Fruit" class="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <FruitItems />
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
};

/** No items: the list shows a message instead. */
export const Empty: Story = {
  render: () => (
    <Select class="w-64" collection={createListCollection({ items: [] })}>
      <SelectTrigger aria-label="Empty fruit list" class="w-full">
        <SelectValue placeholder="Choose fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectEmpty>No fruit available</SelectEmpty>
      </SelectContent>
    </Select>
  ),
};

export default meta;

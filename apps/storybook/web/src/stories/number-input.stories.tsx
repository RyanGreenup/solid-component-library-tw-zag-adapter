/** The number input, ported from nov-14's showcase demos. */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  NumberInput,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputScrubber,
} from "@ryangreenup/zag-framework-adapter-number-input";
import { createSignal } from "solid-js";
import { expect, userEvent, within } from "storybook/test";

interface QuantityProps {
  disabled?: boolean;
  size?: "lg" | "md" | "sm";
}

/** A controlled quantity, with the parent's value shown below it. */
const Quantity = (props: QuantityProps): JSX.Element => {
  const [value, setValue] = createSignal<number | null>(2);
  return (
    <form class="grid w-64 gap-3">
      <NumberInput
        disabled={props.disabled}
        max={10}
        min={0}
        name="quantity"
        size={props.size}
        value={value()}
        onValueChange={(details) => {
          setValue(details.value);
        }}
      >
        <NumberInputScrubber>Quantity</NumberInputScrubber>
        <NumberInputGroup>
          <NumberInputDecrement />
          <NumberInputInput />
          <NumberInputIncrement />
        </NumberInputGroup>
      </NumberInput>
      <output class="text-sm text-muted-foreground">
        Order quantity: {value()}
      </output>
    </form>
  );
};

const meta = {
  title: "Components/NumberInput",
  parameters: { layout: "centered" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <Quantity />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Increment" }));

    await expect(canvas.getByRole("textbox", { name: "Quantity" })).toHaveValue(
      "3",
    );
    await expect(canvas.getByText("Order quantity: 3")).toBeInTheDocument();
  },
};

export const Disabled: Story = { render: () => <Quantity disabled /> };

export const Sizes: Story = {
  render: () => (
    <div class="grid gap-4">
      <Quantity size="sm" />
      <Quantity />
      <Quantity size="lg" />
    </div>
  ),
};

export default meta;

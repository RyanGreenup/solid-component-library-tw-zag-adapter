/**
 * The accordion of `@ryangreenup/zag-framework-adapter-accordion`, ported
 * from nov-14's showcase demos.
 */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Accordion } from "@ryangreenup/zag-framework-adapter-accordion";
import { expect, userEvent, waitFor, within } from "storybook/test";

import {
  AccordionBasicDemo,
  AccordionBordersDemo,
  AccordionCardDemo,
  AccordionDisabledDemo,
  AccordionMainDemo,
  AccordionMultipleDemo,
  AccordionRtlDemo,
} from "./accordion/demos";

const meta = {
  title: "Components/Accordion",
  component: Accordion,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Accordion>;

type Story = StoryObj<typeof meta>;

interface PlayContext {
  canvasElement: HTMLElement;
}

/** One item open at a time: opening another closes the first. */
export const Default: Story = {
  render: () => <AccordionMainDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const canvas = within(canvasElement);
    const shipping = canvas.getByRole("button", {
      name: "What are your shipping options?",
    });
    const returns = canvas.getByRole("button", {
      name: "What is your return policy?",
    });

    await expect(shipping).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(returns);

    await expect(returns).toHaveAttribute("aria-expanded", "true");
    await waitFor(async () => {
      await expect(shipping).toHaveAttribute("aria-expanded", "false");
    });
    await expect(
      await canvas.findByText(/Returns accepted within 30 days/u),
    ).toBeVisible();
  },
};

export const Basic: Story = { render: () => <AccordionBasicDemo /> };

/** `multiple` keeps the open items open. */
export const Multiple: Story = {
  render: () => <AccordionMultipleDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const triggers = within(canvasElement).getAllByRole("button");
    const [first, second] = triggers;
    if (first === undefined || second === undefined) {
      throw new Error("The demo has fewer than two items");
    }

    await expect(first).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(second);

    await expect(second).toHaveAttribute("aria-expanded", "true");
    await expect(first).toHaveAttribute("aria-expanded", "true");
  },
};

/** A disabled item's trigger cannot be pressed. */
export const Disabled: Story = {
  render: () => <AccordionDisabledDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    await expect(
      within(canvasElement).getByRole("button", {
        name: "Premium feature information",
      }),
    ).toBeDisabled();
  },
};

export const Borders: Story = { render: () => <AccordionBordersDemo /> };

export const Card: Story = { render: () => <AccordionCardDemo /> };

export const Rtl: Story = { render: () => <AccordionRtlDemo /> };

export default meta;

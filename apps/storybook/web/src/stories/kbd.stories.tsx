/** The keyboard key, ported from nov-14's showcase demos (`ui-kbd`). */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Kbd, KbdGroup } from "@ryangreenup/zag-framework-adapter-kbd";
import { expect, within } from "storybook/test";

const meta = {
  title: "Components/Kbd",
  component: Kbd,
  parameters: { layout: "centered" },
  args: { children: "Enter", variant: "default" },
} satisfies Meta<typeof Kbd>;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => <Kbd {...args} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const key = within(canvasElement).getByText("Enter");

    await expect(key.tagName).toBe("KBD");
    await expect(key).toHaveAttribute("data-slot", "kbd");
    await expect(key).toHaveAttribute("data-variant", "default");
  },
};

export const Outline: Story = {
  args: { variant: "outline" },
  render: (args) => <Kbd {...args} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await expect(within(canvasElement).getByText("Enter")).toHaveAttribute(
      "data-variant",
      "outline",
    );
  },
};

/** A chord keeps its press order, left to right, even in RTL content. */
export const Chord: Story = {
  render: () => (
    <KbdGroup aria-label="Shortcut">
      <Kbd>Ctrl</Kbd>
      <span>+</span>
      <Kbd>K</Kbd>
    </KbdGroup>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const group = within(canvasElement).getByLabelText("Shortcut");

    await expect(group).toHaveAttribute("data-slot", "kbd-group");
    await expect(group).toHaveAttribute("dir", "ltr");
    await expect(group.textContent).toBe("Ctrl+K");
  },
};

export default meta;

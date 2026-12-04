/** The separator, ported from nov-14's showcase demos. */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Separator } from "@ryangreenup/zag-framework-adapter-separator";
import { expect, within } from "storybook/test";

const meta = {
  title: "Components/Separator",
  component: Separator,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Separator>;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: (args) => (
    <div class="flex w-64 flex-col gap-3 text-sm">
      <span>Above</span>
      <Separator {...args} />
      <span>Below</span>
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await expect(within(canvasElement).getByRole("separator")).toHaveAttribute(
      "aria-orientation",
      "horizontal",
    );
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <div class="flex h-6 items-center gap-3 text-sm">
      <span>Left</span>
      <Separator {...args} />
      <span>Right</span>
    </div>
  ),
};

export default meta;

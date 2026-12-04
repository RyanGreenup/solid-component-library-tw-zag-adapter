/**
 * The textarea, ported from nov-14's showcase demos. comp-lib has no field
 * component, so the labelled examples pair it with a plain label.
 */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Textarea } from "@ryangreenup/zag-framework-adapter-textarea";
import { expect, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  parameters: { layout: "centered" },
  args: { class: "w-80", placeholder: "Tell us more" },
} satisfies Meta<typeof Textarea>;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const textarea = within(canvasElement).getByPlaceholderText("Tell us more");
    await userEvent.type(textarea, "Two{Enter}lines");

    await expect(textarea).toHaveValue("Two\nlines");
  },
};

export const Disabled: Story = {
  args: { disabled: true, value: "Cannot be edited" },
};

export const WithLabel: Story = {
  render: (args) => (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the label wraps `Textarea`, which renders a <textarea>; the rule cannot see through the component
    <label class="grid w-80 gap-2 text-sm font-medium">
      Notes
      <Textarea {...args} />
      <span class="text-muted-foreground font-normal">Grows as you type.</span>
    </label>
  ),
};

export const Invalid: Story = {
  render: (args) => (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- as above
    <label class="grid w-80 gap-2 text-sm font-medium">
      Notes
      <Textarea {...args} aria-invalid="true" value="Too short" />
      <span class="text-destructive font-normal">
        Write at least 20 characters.
      </span>
    </label>
  ),
};

export default meta;

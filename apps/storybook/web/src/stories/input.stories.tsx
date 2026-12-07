/**
 * The text input, ported from nov-14's showcase demos. comp-lib has no field
 * component, so the labelled examples pair the input with a plain label.
 */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Input } from "@ryangreenup/zag-framework-adapter-input";

const meta = {
  title: "Components/Input",
  component: Input,
  parameters: { layout: "centered" },
  args: { class: "w-80", placeholder: "you@example.com" },
} satisfies Meta<typeof Input>;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div class="flex w-80 flex-col gap-3">
      <Input {...args} placeholder="Small" size="sm" />
      <Input {...args} placeholder="Medium" size="md" />
      <Input {...args} placeholder="Large" size="lg" />
    </div>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, value: "Cannot be edited" },
};

export const File: Story = {
  args: { type: "file" },
};

export const WithLabel: Story = {
  render: (args) => (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the label wraps `Input`, which renders an <input>; the rule cannot see through the component
    <label class="grid w-80 gap-2 text-sm font-medium">
      Email
      <Input {...args} type="email" />
      <span class="text-muted-foreground font-normal">Used to sign in.</span>
    </label>
  ),
};

export const Invalid: Story = {
  render: (args) => (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- as above
    <label class="grid w-80 gap-2 text-sm font-medium">
      Email
      <Input {...args} aria-invalid="true" value="not-an-email" />
      <span class="text-destructive font-normal">
        Enter a valid email address.
      </span>
    </label>
  ),
};

export default meta;

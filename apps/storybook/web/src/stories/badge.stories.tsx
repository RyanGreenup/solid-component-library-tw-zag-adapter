import type { BadgeProps } from "@ryangreenup/zag-framework-adapter-badge";
/** The badge, ported from nov-14's showcase demos. */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import CheckIcon from "@lucide/solid/icons/check";
import ExternalLinkIcon from "@lucide/solid/icons/external-link";
import { Badge } from "@ryangreenup/zag-framework-adapter-badge";
import { expect, within } from "storybook/test";

// The controls are the badge's look only. The full props take `render` or
// children, never both, so a story spreads these and adds one of the two.
type BadgeArgs = Pick<BadgeProps, "pill" | "size" | "variant">;

const meta = {
  title: "Components/Badge",
  component: Badge,
  parameters: { layout: "centered" },
  args: { pill: false, size: "md", variant: "default" },
} satisfies Meta<BadgeArgs>;

type Story = StoryObj<BadgeArgs>;

export const Default: Story = {
  render: (args) => <Badge {...args}>New</Badge>,
};

export const Variants: Story = {
  render: (args) => (
    <div class="flex max-w-lg flex-wrap items-center gap-3">
      <Badge {...args} variant="default">
        Default
      </Badge>
      <Badge {...args} variant="secondary">
        Secondary
      </Badge>
      <Badge {...args} variant="outline">
        Outline
      </Badge>
      <Badge {...args} variant="ghost">
        Ghost
      </Badge>
      <Badge {...args} variant="link">
        Link
      </Badge>
      <Badge {...args} variant="destructive">
        Destructive
      </Badge>
      <Badge {...args} variant="info">
        Information
      </Badge>
      <Badge {...args} variant="success">
        Success
      </Badge>
      <Badge {...args} variant="warning">
        Warning
      </Badge>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div class="flex items-center gap-3">
      <Badge {...args} size="sm">
        Small
      </Badge>
      <Badge {...args} size="md">
        Medium
      </Badge>
      <Badge {...args} size="lg">
        Large
      </Badge>
    </div>
  ),
};

export const PillAndIcon: Story = {
  render: (args) => (
    <Badge {...args} pill variant="success">
      <CheckIcon aria-hidden="true" data-icon="inline-start" />
      Published
    </Badge>
  ),
};

/** `render` puts the badge's props on a link, with no wrapper element. */
export const AsLink: Story = {
  render: (args) => (
    <Badge
      {...args}
      render={(props) => (
        <a {...props()} href="#badge-details">
          Details
          <ExternalLinkIcon aria-hidden="true" data-icon="inline-end" />
        </a>
      )}
      variant="outline"
    />
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Details" });

    await expect(link).toHaveAttribute("data-slot", "badge");
    await expect(link).toHaveAttribute("data-variant", "outline");
  },
};

export default meta;

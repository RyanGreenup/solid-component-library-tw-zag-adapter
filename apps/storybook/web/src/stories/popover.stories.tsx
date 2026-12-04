/** The popover, ported from nov-14's showcase demos. */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
} from "@ryangreenup/zag-framework-adapter-popover";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/Popover",
  component: Popover,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Popover>;

type Story = StoryObj<typeof meta>;

/** Modal, with a header, a body, a footer action and a close button. */
export const Default: Story = {
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger
        render={(props) => (
          <Button {...props()} variant="outline">
            Notification settings
          </Button>
        )}
      />
      <PopoverContent showCloseButton>
        <PopoverArrow />
        <PopoverHeader
          description="Choose how updates arrive."
          title="Notifications"
        />
        <PopoverBody>
          <p class="text-muted-foreground">
            Receive a daily digest of workspace activity.
          </p>
        </PopoverBody>
        <PopoverFooter>
          <PopoverClose
            render={(props) => (
              <Button {...props()} size="sm">
                Save preferences
              </Button>
            )}
          />
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Notification settings" }),
    );
    const page = within(document.body);
    await waitFor(async () => {
      await expect(
        page.getByRole("dialog", { name: "Notifications" }),
      ).toBeVisible();
    });
    await userEvent.click(
      page.getByRole("button", { name: "Save preferences" }),
    );
    await waitFor(async () => {
      await expect(page.queryByRole("dialog")).not.toBeInTheDocument();
    });
  },
};

/** Nonmodal and above its trigger: the page stays usable while it is open. */
export const Nonmodal: Story = {
  args: { modal: false, positioning: { placement: "top" } },
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger
        render={(props) => (
          <Button {...props()} variant="outline">
            Quick reference
          </Button>
        )}
      />
      <PopoverContent>
        <PopoverArrow />
        <PopoverHeader>Keyboard shortcuts</PopoverHeader>
        <PopoverBody>
          <p>Press Escape to dismiss this panel.</p>
        </PopoverBody>
        <PopoverFooter>
          <PopoverClose>Got it</PopoverClose>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  ),
};

export default meta;

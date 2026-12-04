/**
 * The checkbox, ported from nov-14's showcase demos. nov-14 named each box
 * with its `Label` component and showed one inside a `Field`; comp-lib has
 * neither, so the boxes are named by the checkbox's own `CheckboxLabel`.
 */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  Checkbox,
  CheckboxGroup,
  CheckboxLabel,
} from "@ryangreenup/zag-framework-adapter-checkbox";
import { createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Checkbox>;

type Story = StoryObj<typeof meta>;

/** A receive-updates box whose owner holds the checked state. */
const ControlledCheckbox = (): JSX.Element => {
  const [checked, setChecked] = createSignal(false);
  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <Checkbox
          checked={checked()}
          onCheckedChange={(details) => {
            setChecked(details.checked === true);
          }}
        >
          <CheckboxLabel>Receive updates</CheckboxLabel>
        </Checkbox>
      </div>
      <p class="text-sm text-muted-foreground">Selected: {String(checked())}</p>
    </div>
  );
};

/** One box named by its label part; clicking the label toggles it. */
export const Default: Story = {
  render: (args) => (
    <div class="flex items-center gap-2">
      <Checkbox {...args} name="terms">
        <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
      </Checkbox>
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole("checkbox", {
      name: "Accept terms and conditions",
    });
    await userEvent.click(canvas.getByText("Accept terms and conditions"));
    await waitFor(async () => {
      await expect(box).toBeChecked();
    });
  },
};

/** Checked, mixed, disabled, and disabled while checked. */
export const States: Story = {
  render: () => (
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-2">
        <Checkbox defaultChecked>
          <CheckboxLabel>Checked</CheckboxLabel>
        </Checkbox>
      </div>
      <div class="flex items-center gap-2">
        <Checkbox defaultChecked="indeterminate">
          <CheckboxLabel>Mixed selection</CheckboxLabel>
        </Checkbox>
      </div>
      <div class="flex items-center gap-2">
        <Checkbox disabled>
          <CheckboxLabel>Disabled</CheckboxLabel>
        </Checkbox>
      </div>
      <div class="flex items-center gap-2">
        <Checkbox defaultChecked disabled>
          <CheckboxLabel>Disabled and checked</CheckboxLabel>
        </Checkbox>
      </div>
    </div>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const mixed = canvas.getByRole("checkbox", { name: "Mixed selection" });
    await waitFor(async () => {
      await expect(mixed).toBePartiallyChecked();
    });
    await userEvent.click(mixed);
    await waitFor(async () => {
      await expect(mixed).toBeChecked();
    });
    await expect(
      canvas.getByRole("checkbox", { name: "Disabled" }),
    ).toBeDisabled();
  },
};

/** The owner holds the checked state and shows it below. */
export const Controlled: Story = {
  render: () => <ControlledCheckbox />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Receive updates" }),
    );
    await waitFor(async () => {
      await expect(canvas.getByText("Selected: true")).toBeInTheDocument();
    });
  },
};

/** Three channels sharing one list of values; one is unavailable. */
export const Group: Story = {
  render: () => (
    <CheckboxGroup
      aria-label="Notification channels"
      defaultValue={["email"]}
      name="channels"
    >
      <div class="flex items-center gap-2">
        <Checkbox value="email">
          <CheckboxLabel>Email</CheckboxLabel>
        </Checkbox>
      </div>
      <div class="flex items-center gap-2">
        <Checkbox value="sms">
          <CheckboxLabel>SMS</CheckboxLabel>
        </Checkbox>
      </div>
      <div class="flex items-center gap-2">
        <Checkbox disabled value="push">
          <CheckboxLabel>Push notifications (unavailable)</CheckboxLabel>
        </Checkbox>
      </div>
    </CheckboxGroup>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox", { name: "Email" })).toBeChecked();
    const sms = canvas.getByRole("checkbox", { name: "SMS" });
    await userEvent.click(sms);
    await waitFor(async () => {
      await expect(sms).toBeChecked();
    });
  },
};

/** A label with a description beside the box, in place of nov-14's Field. */
export const WithDescription: Story = {
  render: () => (
    <div class="flex w-80 items-start gap-3">
      <Checkbox aria-describedby="marketing-description" name="marketing">
        <div class="flex flex-col gap-1">
          <CheckboxLabel>Marketing emails</CheckboxLabel>
          <p class="text-sm text-muted-foreground" id="marketing-description">
            Choose whether to receive product updates.
          </p>
        </div>
      </Checkbox>
    </div>
  ),
};

export default meta;

import type { SegmentGroupProps } from "@ryangreenup/zag-framework-adapter-segment-group";
/**
 * The segment group, ported from nov-14's showcase demos, plus the two
 * switchers a flame graph uses it for: the view and the text alignment.
 */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "@ryangreenup/zag-framework-adapter-segment-group";
import { createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/SegmentGroup",
  component: SegmentGroup,
  args: { "aria-label": "View", defaultValue: "list" },
} satisfies Meta<typeof SegmentGroup>;

type Story = StoryObj<typeof meta>;

/** A flame graph's view switcher, with the owner holding the view. */
const ViewSwitcher = (): JSX.Element => {
  const [view, setView] = createSignal("flame");
  return (
    <div class="flex flex-col gap-3">
      <SegmentGroup
        aria-label="Flame graph view"
        class="w-fit rounded-lg p-1"
        onValueChange={(details) => {
          setView(details.value ?? "flame");
        }}
        value={view()}
      >
        <SegmentGroupItem class="px-3 py-1.5 text-sm" value="table">
          <SegmentGroupItemText>Top table</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem class="px-3 py-1.5 text-sm" value="flame">
          <SegmentGroupItemText>Flame graph</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem class="px-3 py-1.5 text-sm" value="both">
          <SegmentGroupItemText>Both</SegmentGroupItemText>
        </SegmentGroupItem>
      </SegmentGroup>
      <output class="text-sm text-muted-foreground">Showing: {view()}</output>
    </div>
  );
};

/**
 * List, grid, and a disabled board segment.
 *
 * @param args - The story's args, spread on the group.
 * @returns The group.
 */
const renderViews = (args: SegmentGroupProps): JSX.Element => (
  <SegmentGroup {...args} class="w-fit rounded-lg p-1">
    <SegmentGroupItem class="px-4 py-2" value="list">
      <SegmentGroupItemText>List</SegmentGroupItemText>
    </SegmentGroupItem>
    <SegmentGroupItem class="px-4 py-2" value="grid">
      <SegmentGroupItemText>Grid</SegmentGroupItemText>
    </SegmentGroupItem>
    <SegmentGroupItem class="px-4 py-2" disabled value="board">
      <SegmentGroupItemText>Board</SegmentGroupItemText>
    </SegmentGroupItem>
  </SegmentGroup>
);

/** List, grid, and a disabled board segment. */
export const Default: Story = {
  render: renderViews,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const grid = canvas.getByRole("radio", { name: "Grid" });
    await userEvent.click(canvas.getByText("Grid"));
    await waitFor(async () => {
      await expect(grid).toBeChecked();
    });
    await expect(canvas.getByRole("radio", { name: "Board" })).toBeDisabled();
  },
};

/** A line under the checked segment instead of a filled box. */
export const Underline: Story = { ...Default, args: { variant: "underline" } };

/** Segments stacked in a column. */
export const Vertical: Story = {
  ...Default,
  args: { orientation: "vertical" },
};

/** Every segment disabled. */
export const Disabled: Story = {
  args: { disabled: true },
  render: renderViews,
};

/** "Top table / Flame graph / Both", driven from the keyboard. */
export const FlameGraphView: Story = {
  render: () => <ViewSwitcher />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const flame = canvas.getByRole("radio", { name: "Flame graph" });
    await expect(flame).toBeChecked();
    flame.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(async () => {
      await expect(canvas.getByRole("radio", { name: "Both" })).toBeChecked();
      await expect(canvas.getByText("Showing: both")).toBeInTheDocument();
    });
    await userEvent.click(canvas.getByText("Top table"));
    await waitFor(async () => {
      await expect(canvas.getByText("Showing: table")).toBeInTheDocument();
    });
  },
};

/** Icon-only segments named by `aria-label`, for text alignment. */
export const TextAlign: Story = {
  render: () => (
    <SegmentGroup
      aria-label="Text align"
      class="w-fit rounded-lg p-1"
      defaultValue="left"
    >
      <SegmentGroupItem
        aria-label="Align left"
        class="px-3 py-1.5"
        value="left"
      >
        <span aria-hidden="true">L</span>
      </SegmentGroupItem>
      <SegmentGroupItem
        aria-label="Align right"
        class="px-3 py-1.5"
        value="right"
      >
        <span aria-hidden="true">R</span>
      </SegmentGroupItem>
    </SegmentGroup>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("R"));
    await waitFor(async () => {
      await expect(
        canvas.getByRole("radio", { name: "Align right" }),
      ).toBeChecked();
    });
  },
};

export default meta;

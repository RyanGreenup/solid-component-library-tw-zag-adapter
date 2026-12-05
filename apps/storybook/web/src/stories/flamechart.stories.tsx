/**
 * The flame graph: an ECharts canvas composed with the table, search, menu
 * and dialog of the component library.
 */
import type { FlameFrame } from "@ryangreenup/zag-framework-adapter-flamechart";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Flamegraph,
  FoldedStacksDialog,
} from "@ryangreenup/zag-framework-adapter-flamechart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-select";
import { For, createMemo, createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { CPU_PROFILE, DIFF_PROFILE, EXAMPLE_FOLDED } from "./flamechart/data";

interface ProfileOption {
  label: string;
  value: string;
}

const CPU: ProfileOption = { label: "CPU profile (Go)", value: "cpu" };
const DIFF: ProfileOption = {
  label: "Diff profile (baseline vs comparison)",
  value: "diff",
};
const PASTED: ProfileOption = {
  label: "Pasted folded stacks",
  value: "pasted",
};

/**
 * The flame graph with a choice of profile and a dialog to paste one, both
 * in the header.
 *
 * @returns The flame graph.
 */
const Playground = (): JSX.Element => {
  const [choice, setChoice] = createSignal("cpu");
  const [pasted, setPasted] = createSignal<FlameFrame>();
  const [isDialogOpen, setDialogOpen] = createSignal(false);
  const profiles = createMemo(() =>
    createListCollection({
      items: pasted() === undefined ? [CPU, DIFF] : [CPU, DIFF, PASTED],
    }),
  );
  const profile = (): FlameFrame => {
    if (choice() === "diff") {
      return DIFF_PROFILE;
    }
    return (choice() === "pasted" ? pasted() : undefined) ?? CPU_PROFILE;
  };
  return (
    <>
      <Flamegraph
        data={profile()}
        extraHeaderElements={
          <>
            <Select
              collection={profiles()}
              value={[choice()]}
              onValueChange={(details) => {
                setChoice(details.value[0] ?? "cpu");
              }}
            >
              <SelectTrigger aria-label="Profile" class="w-72">
                <SelectValue placeholder="Profile" />
              </SelectTrigger>
              <SelectContent>
                <For each={profiles().items}>
                  {(option) => (
                    <SelectItem item={option}>{option.label}</SelectItem>
                  )}
                </For>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(true);
              }}
            >
              Load folded stacks...
            </Button>
          </>
        }
      />
      <FoldedStacksDialog
        defaultBaseline={EXAMPLE_FOLDED}
        open={isDialogOpen()}
        onLoad={(frame) => {
          setPasted(frame);
          setChoice("pasted");
        }}
        onOpenChange={setDialogOpen}
      />
    </>
  );
};

const meta = {
  title: "Components/Flamechart",
  parameters: { layout: "padded" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** A CPU profile. Click a bar for its menu, or a symbol to highlight it. */
export const Default: Story = {
  render: () => <Flamegraph data={CPU_PROFILE} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const rows = (): number =>
      canvasElement.querySelectorAll('[data-slot="flamegraph-symbol"]').length;
    await waitFor(async () => {
      await expect(rows()).toBeGreaterThan(1);
    });
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "Search" }),
      "syscall",
    );

    // Only the one syscall symbol is left once typing pauses
    await waitFor(async () => {
      await expect(rows()).toBe(1);
    });
  },
};

/** Two profiles compared: each bar is colored by how its share changed. */
export const Diff: Story = {
  render: () => <Flamegraph data={DIFF_PROFILE} />,
};

/** Pick a profile, or paste folded stacks to make one. */
export const WithProfilePicker: Story = {
  render: () => <Playground />,
};

/** Only the graph: no header, no table and no context menu. */
export const FlameGraphOnly: Story = {
  render: () => <Flamegraph data={CPU_PROFILE} showFlameGraphOnly />,
};

/** The table above the graph, as on a narrow page. */
export const Vertical: Story = {
  render: () => <Flamegraph data={CPU_PROFILE} vertical />,
};

export default meta;

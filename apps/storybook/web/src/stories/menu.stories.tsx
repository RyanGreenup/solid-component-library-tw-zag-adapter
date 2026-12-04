/**
 * The menu, ported from nov-14's `ui-menu` and `ui-context-menu` showcase
 * demos, and a menu opened where a chart was clicked.
 */
import type { MenuProps, Point } from "@ryangreenup/zag-framework-adapter-menu";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ryangreenup/zag-framework-adapter-menu";
import { For, createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

/**
 * A document's actions: a group, a submenu, a checkbox, a radio group and a
 * destructive action.
 *
 * @param props - The menu's props.
 * @returns The menu.
 */
const DocumentMenu = (props: MenuProps): JSX.Element => {
  const [grid, setGrid] = createSignal(true);
  const [sort, setSort] = createSignal("name");
  return (
    <Menu {...props}>
      <MenuTrigger
        render={(trigger) => (
          <Button {...trigger()} variant="outline">
            Document actions
          </Button>
        )}
      />
      <MenuContent>
        <MenuGroup heading="Document">
          <MenuItem value="rename">
            Rename<MenuShortcut>F2</MenuShortcut>
          </MenuItem>
          <MenuItem disabled value="archive">
            Archive
          </MenuItem>
        </MenuGroup>
        <MenuSub>
          <MenuSubTrigger>Share</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem value="link">Copy link</MenuItem>
            <MenuItem value="email">Send by email</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator />
        <MenuCheckboxItem
          checked={grid()}
          closeOnSelect={false}
          onCheckedChange={(checked) => {
            setGrid(checked);
          }}
          value="grid"
        >
          Show grid
        </MenuCheckboxItem>
        <MenuRadioGroup
          heading="Sort by"
          onValueChange={(details) => {
            setSort(details.value);
          }}
          value={sort()}
        >
          <MenuRadioItem closeOnSelect={false} value="name">
            Name
          </MenuRadioItem>
          <MenuRadioItem closeOnSelect={false} value="modified">
            Last modified
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem value="delete" variant="destructive">
          Delete document
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

/**
 * A right-click area with a file's actions, from nov-14's context menu demo.
 *
 * @param props - The menu's props.
 * @returns The area and its menu.
 */
const FileContext = (props: MenuProps): JSX.Element => {
  const [pinned, setPinned] = createSignal(false);
  return (
    <Menu {...props}>
      <MenuContextTrigger class="flex h-48 w-80 items-center justify-center rounded-xl border border-dashed bg-muted/30 text-sm text-muted-foreground">
        Right-click this document
      </MenuContextTrigger>
      <MenuContent>
        <MenuGroup heading="Quarterly report">
          <MenuItem value="open">
            Open<MenuShortcut>Enter</MenuShortcut>
          </MenuItem>
          <MenuItem value="rename">
            Rename<MenuShortcut>F2</MenuShortcut>
          </MenuItem>
        </MenuGroup>
        <MenuSub>
          <MenuSubTrigger>Share</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem value="link">Copy link</MenuItem>
            <MenuItem value="invite">Invite collaborators</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator />
        <MenuCheckboxItem
          checked={pinned()}
          closeOnSelect={false}
          onCheckedChange={(checked) => {
            setPinned(checked);
          }}
          value="pin"
        >
          Pinned
        </MenuCheckboxItem>
        <MenuItem disabled value="download">
          Download unavailable
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="delete" variant="destructive">
          Delete document
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

// Pixels: bar rows, where the play test clicks, and how near the box sits.
const ROW_HEIGHT = 32;
const ROW_GAP = 4;
const CLICK_INSET = 20;
const SLACK_X = 8;
const SLACK_Y = 16;

// The stand-in flame graph's bars; `start` and `width` are percentages.
const FRAMES = [
  { depth: 0, name: "main", start: 0, width: 100 },
  { depth: 1, name: "load", start: 0, width: 35 },
  { depth: 1, name: "render", start: 35, width: 65 },
  { depth: 2, name: "parse", start: 5, width: 25 },
  { depth: 2, name: "layout", start: 40, width: 40 },
  { depth: 3, name: "measure", start: 45, width: 20 },
] as const;

/**
 * A flame graph drawn with plain divs, standing in for a chart canvas: no bar
 * has a trigger of its own. A click on a bar opens the menu at the pointer,
 * through `anchorPoint` and a controlled `open`.
 *
 * @returns The graph, its menu, and the last action taken.
 */
const FlameGraphMenu = (): JSX.Element => {
  const [open, setOpen] = createSignal(false);
  const [point, setPoint] = createSignal<Point>();
  const [frame, setFrame] = createSignal("");
  const [lastAction, setLastAction] = createSignal("none");
  return (
    <div class="grid w-[32rem] gap-3">
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a stand-in for a chart canvas, which takes pointer input only */}
      <div
        class="relative h-36 rounded-lg border bg-muted/30"
        data-testid="flame-graph"
        onClick={(event) => {
          const { target } = event;
          const name =
            target instanceof HTMLElement ? target.dataset["frame"] : undefined;
          if (name !== undefined) {
            setFrame(name);
            setPoint({ x: event.clientX, y: event.clientY });
            setOpen(true);
          }
        }}
      >
        <For each={FRAMES}>
          {(bar) => (
            <div
              class="absolute h-7 cursor-pointer truncate rounded-sm border border-background bg-primary/70 px-1.5 text-xs leading-7 text-primary-foreground hover:bg-primary"
              data-frame={bar.name}
              style={{
                bottom: `${String(bar.depth * ROW_HEIGHT + ROW_GAP)}px`,
                left: `${String(bar.start)}%`,
                width: `${String(bar.width)}%`,
              }}
            >
              {bar.name}
            </div>
          )}
        </For>
      </div>
      <output class="text-sm text-muted-foreground">
        Last action: {lastAction()}
      </output>
      <Menu
        anchorPoint={point()}
        aria-label="Frame actions"
        onOpenChange={(details) => {
          setOpen(details.open);
        }}
        onSelect={(details) => {
          setLastAction(`${details.value} ${frame()}`);
        }}
        open={open()}
      >
        <MenuContent>
          <MenuGroup heading={frame()}>
            <MenuItem value="focus">Focus on frame</MenuItem>
            <MenuItem value="copy">Copy frame name</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="hide" variant="destructive">
            Hide frame
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
};

const meta = {
  title: "Components/Menu",
  component: Menu,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Menu>;

type Story = StoryObj<typeof meta>;

/** A button's menu, with a submenu, a checkbox and a radio group. */
export const Default: Story = {
  render: (args) => <DocumentMenu {...args} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Document actions" }),
    );
    const page = within(document.body);
    await waitFor(async () => {
      await expect(page.getByRole("menu")).toBeVisible();
    });
    await userEvent.click(
      page.getByRole("menuitemcheckbox", { name: "Show grid" }),
    );
    await expect(
      page.getByRole("menuitemcheckbox", { name: "Show grid" }),
    ).toHaveAttribute("aria-checked", "false");
    await userEvent.click(page.getByRole("menuitem", { name: /Rename/u }));
    await waitFor(async () => {
      await expect(page.queryByRole("menu")).not.toBeInTheDocument();
    });
  },
};

/** The same menu right to left: the submenu opens to the left. */
export const RightToLeft: Story = {
  args: { dir: "rtl" },
  render: (args) => <DocumentMenu {...args} />,
};

/** Opened by a right-click, at the pointer. Set `dir` for right to left. */
export const ContextMenu: Story = {
  render: (args) => <FileContext {...args} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const area = within(canvasElement).getByRole("button", {
      name: "Right-click this document",
    });
    await userEvent.pointer({ keys: "[MouseRight]", target: area });
    const page = within(document.body);
    await waitFor(async () => {
      await expect(
        page.getByRole("menuitem", { name: /Rename/u }),
      ).toBeVisible();
    });
    await userEvent.keyboard("{Escape}");
    await waitFor(async () => {
      await expect(page.queryByRole("menu")).not.toBeInTheDocument();
    });
  },
};

/**
 * Opened where a bar of a chart was clicked: `anchorPoint` with a controlled
 * `open`, and no trigger element.
 */
export const OpenAtPoint: Story = {
  render: () => <FlameGraphMenu />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByText("parse");
    const rect = bar.getBoundingClientRect();
    const x = Math.round(rect.left + CLICK_INSET);
    const y = Math.round(rect.top + rect.height / 2);
    await userEvent.pointer({
      coords: { clientX: x, clientY: y },
      keys: "[MouseLeft]",
      target: bar,
    });
    const page = within(document.body);
    const menu = await page.findByRole("menu", { name: "Frame actions" });
    await waitFor(async () => {
      await expect(menu).toBeVisible();
      const box = menu.getBoundingClientRect();
      await expect({
        nearX: Math.abs(box.left - x) <= SLACK_X,
        nearY: Math.abs(box.top - y) <= SLACK_Y,
      }).toStrictEqual({ nearX: true, nearY: true });
    });
    await expect(
      page.getAllByRole("menuitem").map((item) => item.textContent),
    ).toStrictEqual(["Focus on frame", "Copy frame name", "Hide frame"]);
    await userEvent.click(
      page.getByRole("menuitem", { name: "Copy frame name" }),
    );
    await waitFor(async () => {
      await expect(page.queryByRole("menu")).not.toBeInTheDocument();
    });
    await expect(canvas.getByText("Last action: copy parse")).toBeVisible();
  },
};

export default meta;

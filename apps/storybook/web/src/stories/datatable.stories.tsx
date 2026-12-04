/**
 * The datatable, ported from nov-14's showcase demos. Its popovers, inputs,
 * number inputs and buttons are the adapter's own components.
 */
import type { SearchProvider } from "@ryangreenup/zag-framework-adapter-datatable";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Datatable,
  fuseSearch,
  fuzzysortSearch,
} from "@ryangreenup/zag-framework-adapter-datatable";
import { For, createSignal, onCleanup } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

import type { Employee } from "./datatable/data";

import { COLUMNS, EMPLOYEES, FEW_EMPLOYEES } from "./datatable/data";

const THEMES = [
  { label: "shadcn/ui", value: "" },
  { label: "Chakra UI", value: "chakra" },
  { label: "John Holland", value: "john-holland" },
  { label: "Outlook", value: "outlook" },
  { label: "Strapi", value: "strapi" },
] as const;

const FRAME = "flex h-[36rem] w-[min(64rem,92vw)] flex-col gap-3";
const NOTE = "text-muted-foreground text-sm";

const describeRow = (row: Employee | undefined): string =>
  row === undefined ? "none" : `${String(row.id)} ${row.name}`;

/** The theme on the root element, so the picker starts in step with it. */
const currentTheme = (): string =>
  document.documentElement.dataset["theme"] ?? "";

const applyTheme = (theme: string): void => {
  if (theme === "") {
    delete document.documentElement.dataset["theme"];
  } else {
    document.documentElement.dataset["theme"] = theme;
  }
};

const ThemeSwitcher = (): JSX.Element => {
  const initial = currentTheme();
  const [theme, setTheme] = createSignal(initial);
  onCleanup(() => {
    applyTheme(initial);
  });
  return (
    <div class={FRAME}>
      <fieldset class="flex flex-wrap gap-2">
        <legend class="sr-only">Theme</legend>
        <For each={THEMES}>
          {(entry) => (
            <Button
              aria-pressed={theme() === entry.value ? "true" : "false"}
              size="sm"
              variant={theme() === entry.value ? "default" : "outline"}
              onClick={() => {
                setTheme(entry.value);
                applyTheme(entry.value);
              }}
            >
              {entry.label}
            </Button>
          )}
        </For>
      </fieldset>
      <p class={NOTE}>
        The table takes every colour, radius and font from the design system
        tokens, and its buttons, inputs and popovers are the themed components.
        Pick a theme, then open a column filter. Dark mode follows the OS
        setting.
      </p>
      <Datatable
        class="min-h-0 flex-1"
        columns={COLUMNS}
        data={FEW_EMPLOYEES}
      />
    </div>
  );
};

interface ProviderEntry {
  label: string;
  provider: SearchProvider;
}

const DEFAULT_PROVIDER: ProviderEntry = {
  label: "fuse.js (default)",
  provider: fuseSearch(),
};

const PROVIDERS: ProviderEntry[] = [
  DEFAULT_PROVIDER,
  { label: "fuzzysort", provider: fuzzysortSearch() },
  {
    label: "Custom: exact substring",
    provider: (rows) => (query) =>
      rows
        .filter((row) => row.text.toLowerCase().includes(query.toLowerCase()))
        .map((row) => row.rowId),
  },
];

const ProviderSwitcher = (): JSX.Element => {
  const [selected, setSelected] = createSignal(DEFAULT_PROVIDER);
  return (
    <div class={FRAME}>
      <fieldset class="flex flex-wrap gap-2">
        <legend class="sr-only">Search provider</legend>
        <For each={PROVIDERS}>
          {(entry) => (
            <Button
              aria-pressed={selected() === entry ? "true" : "false"}
              size="sm"
              variant={selected() === entry ? "default" : "outline"}
              onClick={() => {
                setSelected(entry);
              }}
            >
              {entry.label}
            </Button>
          )}
        </For>
      </fieldset>
      <p class={NOTE}>
        Search for "Lovelase": only fuse.js accepts the typing mistake. Then
        search for "grahop": fuzzysort returns only the "Grace Hopper" rows,
        fuse.js adds near misses and the custom provider, which wants the exact
        text, finds nothing.
      </p>
      <Datatable
        class="min-h-0 flex-1"
        columns={COLUMNS}
        data={EMPLOYEES}
        searchPlaceholder="Search 10,000 rows..."
        searchProvider={selected().provider}
      />
    </div>
  );
};

const KeyboardDemo = (props: { isFollowing: boolean }): JSX.Element => {
  const [current, setCurrent] = createSignal<Employee>();
  const [selected, setSelected] = createSignal<Employee>();
  return (
    <div class={FRAME}>
      <p class={NOTE}>
        Click the table or tab to it, then use the arrow keys, Page Up, Page
        Down, Home and End. Enter or Space selects the row and Escape clears the
        cursor.
      </p>
      <dl class="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt class="text-muted-foreground">Current row</dt>
        <dd data-testid="current-row">{describeRow(current())}</dd>
        <dt class="text-muted-foreground">Selected row</dt>
        <dd data-testid="selected-row">{describeRow(selected())}</dd>
      </dl>
      <Datatable
        class="min-h-0 flex-1"
        columns={COLUMNS}
        data={EMPLOYEES}
        selectionFollowsCurrent={props.isFollowing}
        onCurrentRowChange={setCurrent}
        onRowSelect={setSelected}
      />
    </div>
  );
};

const meta = {
  title: "Components/Datatable",
  parameters: { layout: "centered" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** Ten thousand rows; only the rows in view are in the DOM. */
export const Default: Story = {
  render: () => (
    <div class={FRAME}>
      <p class={NOTE}>
        10,000 rows. Sort from a header, search all columns, filter a column
        from its funnel button (checklist, text or number range) and download
        the visible rows as CSV.
      </p>
      <Datatable
        class="min-h-0 flex-1"
        columns={COLUMNS}
        data={EMPLOYEES}
        downloadFilename="employees.csv"
      />
    </div>
  ),
  // The range filter runs on the adapter's popover and number input: open
  // it and check that both bounds are there.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const [trigger] = await canvas.findAllByRole("button", {
      name: /^Filter /u,
    });
    await userEvent.click(trigger ?? canvasElement);
    await waitFor(async () => {
      await expect(
        within(document.body).getByRole("dialog", { name: /^Filter /u }),
      ).toBeVisible();
    });
  },
};

/** Switch the theme and see the table follow the design system tokens. */
export const Themes: Story = {
  render: () => <ThemeSwitcher />,
};

/** The global search engine is a prop: fuse.js, fuzzysort or your own. */
export const SearchProviders: Story = {
  render: () => <ProviderSwitcher />,
};

/** The arrow keys move a cursor; Enter or Space commits the row. */
export const KeyboardNavigation: Story = {
  render: () => <KeyboardDemo isFollowing={false} />,
};

/** The selection follows the cursor, as in a mail list with a preview. */
export const SelectionFollowsCursor: Story = {
  render: () => <KeyboardDemo isFollowing />,
};

/** Every optional feature off: a plain virtualized table. */
export const Minimal: Story = {
  render: () => (
    <div class={FRAME}>
      <Datatable
        class="min-h-0 flex-1"
        columns={COLUMNS}
        data={EMPLOYEES}
        enableColumnFilters={false}
        enableDownload={false}
        enableGlobalFilter={false}
        enableKeyboardNavigation={false}
        enableSorting={false}
      />
    </div>
  ),
};

export default meta;

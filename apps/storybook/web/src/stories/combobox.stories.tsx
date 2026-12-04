/** The combobox, ported from nov-14's showcase demos. */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  SearchableList as SearchableListComponent,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-combobox";
import { For, createMemo, createSignal } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

import {
  FRAMEWORKS,
  PEOPLE,
  PEOPLE_COUNT,
  seededRandom,
} from "./combobox/data";

interface FrameworkPickerProps {
  disabled?: boolean;
  multiple?: boolean;
}

/** A combobox that filters its options as you type, with the value below. */
const FrameworkPicker = (props: FrameworkPickerProps): JSX.Element => {
  const [query, setQuery] = createSignal("");
  const [value, setValue] = createSignal<string[]>([]);
  const collection = createMemo(() =>
    createListCollection({
      items: FRAMEWORKS.filter((item) =>
        item.toLowerCase().includes(query().toLowerCase()),
      ),
    }),
  );
  return (
    <form class="grid w-80 gap-3">
      <Combobox
        collection={collection()}
        disabled={props.disabled}
        multiple={props.multiple}
        name="framework"
        onInputValueChange={(details) => {
          setQuery(details.inputValue);
        }}
        onValueChange={(details) => {
          setValue(details.value);
        }}
        value={value()}
      >
        <ComboboxLabel>Framework</ComboboxLabel>
        <ComboboxInput placeholder="Search frameworks" showClear />
        <ComboboxContent>
          <ComboboxEmpty />
          <ComboboxList>
            <ComboboxGroup heading="Available frameworks">
              <For each={collection().items}>
                {(item) => <ComboboxItem item={item}>{item}</ComboboxItem>}
              </For>
            </ComboboxGroup>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <output class="text-sm text-muted-foreground">
        Selected: {value().join(", ") || "None"}
      </output>
    </form>
  );
};

/** The demo's buttons pick from the list with a fixed seed. */
const BUTTON_SEED = 7;
const random = seededRandom(BUTTON_SEED);
const randomPerson = (): string =>
  PEOPLE[Math.floor(random() * PEOPLE.length)] ?? "";

/**
 * A searchable list of 5000 people. The page owns the cursor, so the buttons
 * can move it, select at random, or make the selection follow the cursor.
 */
const PeopleList = (): JSX.Element => {
  const [value, setValue] = createSignal<string[]>([]);
  // The option under the keyboard or pointer cursor; not the selection.
  const [highlighted, setHighlighted] = createSignal("");
  const [follow, setFollow] = createSignal(false);
  return (
    <div class="grid w-80 gap-3">
      <div class="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setHighlighted(randomPerson());
          }}
          size="sm"
          variant="outline"
        >
          Move cursor
        </Button>
        <Button
          onClick={() => {
            setValue([randomPerson()]);
          }}
          size="sm"
          variant="outline"
        >
          Select random
        </Button>
        <Button
          aria-pressed={follow() ? "true" : "false"}
          onClick={() => {
            setFollow((on) => !on);
          }}
          size="sm"
          variant={follow() ? "default" : "outline"}
        >
          Follow mode
        </Button>
      </div>
      <SearchableListComponent
        emptyText="No people match."
        highlightedValue={highlighted()}
        items={PEOPLE}
        label={`People (${String(PEOPLE_COUNT)})`}
        onHighlightChange={(details) => {
          setHighlighted(details.highlightedValue ?? "");
        }}
        onValueChange={(details) => {
          setValue(details.value);
        }}
        placeholder="Search people"
        selectionFollowsCursor={follow()}
        value={value()}
      />
      <output class="text-sm text-muted-foreground">
        At cursor: {highlighted() || "None"}
      </output>
      <output class="text-sm text-muted-foreground">
        Selected: {value().join(", ") || "None"}
      </output>
    </div>
  );
};

/** Far fewer than the 5000 people: only the rows in view are mounted. */
const MOUNTED_ROWS_LIMIT = 40;

const meta = {
  title: "Components/Combobox",
  parameters: { layout: "centered" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** Type to filter, then pick an option from the portalled list. */
export const Default: Story = {
  render: () => <FrameworkPicker />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const page = within(document.body);
    const input = canvas.getByRole("combobox", { name: "Framework" });
    await userEvent.click(input);
    await userEvent.type(input, "sv");
    await waitFor(async () => {
      await expect(page.getAllByRole("option")).toHaveLength(1);
    });
    await userEvent.click(page.getByRole("option", { name: "Svelte" }));
    await waitFor(async () => {
      await expect(canvas.getByText("Selected: Svelte")).toBeInTheDocument();
    });
    await expect(input).toHaveValue("Svelte");
  },
};

export const Multiple: Story = { render: () => <FrameworkPicker multiple /> };

export const Disabled: Story = {
  render: () => <FrameworkPicker disabled />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("combobox", { name: "Framework" }),
    ).toBeDisabled();
  },
};

/**
 * A combobox used as a long searchable list: a search bar above a virtualized
 * list that it filters.
 */
export const SearchableList: Story = {
  render: () => <PeopleList />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const person = PEOPLE.at(-1) ?? "";
    await expect(canvas.getAllByRole("option").length).toBeLessThan(
      MOUNTED_ROWS_LIMIT,
    );
    await userEvent.type(
      canvas.getByRole("combobox", {
        name: `People (${String(PEOPLE_COUNT)})`,
      }),
      person,
    );
    await waitFor(async () => {
      await expect(canvas.getAllByRole("option")).toHaveLength(1);
    });
    await userEvent.click(canvas.getByRole("option", { name: person }));
    await waitFor(async () => {
      await expect(canvas.getByText(`Selected: ${person}`)).toBeInTheDocument();
    });
  },
};

export default meta;

/**
 * The combobox in Chromium, ported from nov-14's `ui-combobox` tests: opening
 * the portalled list, a controlled selection, clearing, and a disabled field.
 * The searchable list cases are new: filtering, the keyboard over virtual
 * rows, and a cursor moved from outside.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import { For, createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Combobox,
  ComboboxContent,
  ComboboxContext,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxRootProvider,
  SearchableList,
  createListCollection,
  useCombobox,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

const frameworks = createListCollection({ items: ["Solid", "React", "Vue"] });

const FrameworkField = (props: { disabled?: boolean }): JSX.Element => {
  const [value, setValue] = createSignal<string[]>([]);
  return (
    <form aria-label="Framework form">
      <Combobox
        collection={frameworks}
        disabled={props.disabled}
        name="framework"
        onValueChange={(details) => {
          setValue(details.value);
        }}
        value={value()}
      >
        <ComboboxLabel>Framework</ComboboxLabel>
        <ComboboxInput showClear />
        <ComboboxContent>
          <ComboboxList>
            <For each={frameworks.items}>
              {(item) => <ComboboxItem item={item}>{item}</ComboboxItem>}
            </For>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <output aria-label="Selected framework">{value().join(",")}</output>
    </form>
  );
};

// The popup is portalled to the body, outside the render container.
const page = within(document.body);

describe("combobox", () => {
  afterEach(cleanup);

  it("opens a portalled list and selects a controlled value", async () => {
    const screen = render(() => <FrameworkField />);
    const input = screen.getByRole<HTMLInputElement>("combobox", {
      name: "Framework",
    });
    fireEvent.click(input);
    await vi.waitFor(() => {
      expect(page.getByRole("option", { name: "Solid" })).toBeDefined();
    });

    expect(screen.container.contains(page.getByRole("listbox"))).toBe(false);

    fireEvent.click(page.getByRole("option", { name: "Solid" }));
    await vi.waitFor(() => {
      expect(input.value).toBe("Solid");
      expect(screen.getByLabelText("Selected framework").textContent).toBe(
        "Solid",
      );
    });

    expect(
      new FormData(screen.getByRole<HTMLFormElement>("form")).get("framework"),
    ).toBe("Solid");
  });

  it("clears both the input and selection", async () => {
    const screen = render(() => <FrameworkField />);
    fireEvent.click(screen.getByRole("combobox"));
    await vi.waitFor(() => {
      expect(page.getByRole("option", { name: "Vue" })).toBeDefined();
    });
    fireEvent.click(page.getByRole("option", { name: "Vue" }));
    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Clear" })).toBeDefined();
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    await vi.waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>("combobox").value).toBe("");
      expect(screen.getByLabelText("Selected framework").textContent).toBe("");
    });
  });

  it("keeps a disabled combobox out of interaction", () => {
    const screen = render(() => <FrameworkField disabled />);

    expect(screen.getByRole<HTMLInputElement>("combobox").disabled).toBe(true);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("filters a grouped list and shows the empty message", async () => {
    const all = ["Solid", "React", "Vue", "Svelte"];
    const Filtered = (): JSX.Element => {
      const [query, setQuery] = createSignal("");
      const collection = (): ReturnType<typeof createListCollection<string>> =>
        createListCollection({
          items: all.filter((item) =>
            item.toLowerCase().includes(query().toLowerCase()),
          ),
        });
      return (
        <Combobox
          collection={collection()}
          onInputValueChange={(details) => {
            setQuery(details.inputValue);
          }}
        >
          <ComboboxLabel>Framework</ComboboxLabel>
          <ComboboxInput />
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
      );
    };
    const screen = render(() => <Filtered />);
    const input = screen.getByRole<HTMLInputElement>("combobox");
    fireEvent.click(input);
    await vi.waitFor(() => {
      expect(
        page.getByRole("group", { name: "Available frameworks" }),
      ).toBeDefined();
    });
    fireEvent.input(input, { target: { value: "sv" } });
    await vi.waitFor(() => {
      expect(
        page
          .getAllByRole("option")
          .map((option: HTMLElement) => option.textContent),
      ).toStrictEqual(["Svelte"]);
    });
    fireEvent.input(input, { target: { value: "zzz" } });
    await vi.waitFor(() => {
      expect(page.getByText("No results found.")).toBeDefined();
    });
  });
});

/**
 * A combobox run with `useCombobox` and driven from a button outside it.
 *
 * @returns The button, and the combobox.
 */
const ExternalField = (): JSX.Element => {
  const combobox = useCombobox({ collection: frameworks, multiple: true });
  return (
    <div>
      <button
        onClick={() => {
          combobox().setValue(["Solid", "Vue"]);
        }}
        type="button"
      >
        Pick two
      </button>
      <ComboboxRootProvider value={combobox}>
        <ComboboxLabel>Framework</ComboboxLabel>
        <ComboboxInput />
        <ComboboxContext>
          {(api) => (
            <output aria-label="Picked">{api().value.join(",")}</output>
          )}
        </ComboboxContext>
      </ComboboxRootProvider>
    </div>
  );
};

describe("useCombobox", () => {
  afterEach(cleanup);

  it("drives a root provider from outside the combobox", async () => {
    const screen = render(() => <ExternalField />);
    fireEvent.click(screen.getByRole("button", { name: "Pick two" }));
    await vi.waitFor(() => {
      expect(screen.getByLabelText("Picked").textContent).toBe("Solid,Vue");
    });
  });
});

const PEOPLE = Array.from(
  { length: 2000 },
  (_, index) => `Person ${String(index + 1)}`,
);

/**
 * A searchable list whose cursor the page owns, with selection following it.
 *
 * @returns The list, a button that moves its cursor, and the selection.
 */
const CursorField = (): JSX.Element => {
  const [cursor, setCursor] = createSignal("");
  const [value, setValue] = createSignal<string[]>([]);
  return (
    <div>
      <button
        onClick={() => {
          setCursor("Person 1500");
        }}
        type="button"
      >
        Move cursor
      </button>
      <SearchableList
        highlightedValue={cursor()}
        items={PEOPLE}
        label="People"
        onHighlightChange={(details) => {
          setCursor(details.highlightedValue ?? "");
        }}
        onValueChange={(details) => {
          setValue(details.value);
        }}
        selectionFollowsCursor
        value={value()}
      />
      <output aria-label="Selected">{value().join(",")}</output>
    </div>
  );
};

describe("searchable list", () => {
  afterEach(cleanup);

  it("renders only the rows in view and filters them", async () => {
    const screen = render(() => (
      <SearchableList items={PEOPLE} label="People" placeholder="Search" />
    ));
    await vi.waitFor(() => {
      expect(screen.getByRole("option", { name: "Person 1" })).toBeDefined();
    });

    expect(screen.getAllByRole("option").length).toBeLessThan(40);

    fireEvent.input(screen.getByRole("combobox", { name: "People" }), {
      target: { value: "Person 1999" },
    });
    await vi.waitFor(() => {
      expect(
        screen.getAllByRole("option").map((option) => option.textContent),
      ).toStrictEqual(["Person 1999"]);
    });
  });

  it("starts with an empty search when an option is already selected", async () => {
    const screen = render(() => (
      <SearchableList
        items={PEOPLE}
        label="People"
        placeholder="Search"
        value={["Person 3"]}
      />
    ));
    await vi.waitFor(() => {
      expect(
        screen
          .getByRole("option", { name: "Person 3" })
          .getAttribute("aria-selected"),
      ).toBe("true");
    });

    expect(
      screen.getByRole<HTMLInputElement>("combobox", { name: "People" }).value,
    ).toBe("");
    expect(screen.getByRole("option", { name: "Person 1" })).toBeDefined();
  });

  it("selects with the keyboard past the rendered rows", async () => {
    const onSelect = vi.fn<(item: string | undefined) => void>();
    const screen = render(() => (
      <SearchableList
        items={PEOPLE}
        label="People"
        onSelect={(details) => {
          onSelect(details.item);
        }}
      />
    ));
    const input = screen.getByRole("combobox", { name: "People" });
    input.focus();
    await vi.waitFor(() => {
      expect(screen.getByRole("option", { name: "Person 1" })).toBeDefined();
    });
    fireEvent.keyDown(input, { key: "End" });
    await vi.waitFor(() => {
      expect(
        screen.getByRole("option", { name: "Person 2000" }).dataset[
          "highlighted"
        ],
      ).toBe("");
    });
    fireEvent.keyDown(input, { key: "Enter" });
    await vi.waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith("Person 2000");
    });
  });

  it("moves the cursor from outside and follows it with the selection", async () => {
    const screen = render(() => <CursorField />);
    fireEvent.click(screen.getByRole("button", { name: "Move cursor" }));
    await vi.waitFor(() => {
      expect(
        screen.getByRole("option", { name: "Person 1500" }).dataset[
          "highlighted"
        ],
      ).toBe("");
      expect(screen.getByLabelText("Selected").textContent).toBe("Person 1500");
    });
  });
});

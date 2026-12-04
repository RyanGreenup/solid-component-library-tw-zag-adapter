/**
 * The segment group in Chromium. The first two cases are nov-14's
 * `ui-segment-group` tests; the rest cover what a flame graph's view
 * switcher needs: arrow keys, a controlled value, disabled segments and the
 * indicator following the choice.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { For, createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

const VIEWS = [
  { label: "Top table", value: "table" },
  { label: "Flame graph", value: "flame" },
  { label: "Both", value: "both" },
] as const;

/**
 * A view switcher whose owner holds the value, as a flame graph would.
 *
 * @returns The switcher, the value it shows, and a button that sets it.
 */
const ControlledViews = (): JSX.Element => {
  const [view, setView] = createSignal<string>("flame");
  return (
    <>
      <SegmentGroup
        aria-label="View"
        onValueChange={(details) => {
          setView(details.value ?? "");
        }}
        value={view()}
      >
        <For each={VIEWS}>
          {(option) => (
            <SegmentGroupItem value={option.value}>
              <SegmentGroupItemText>{option.label}</SegmentGroupItemText>
            </SegmentGroupItem>
          )}
        </For>
      </SegmentGroup>
      <output>{view()}</output>
      <button
        onClick={() => {
          setView("both");
        }}
        type="button"
      >
        Show both
      </button>
    </>
  );
};

describe("segment-group", () => {
  afterEach(cleanup);

  it("names the group and changes its selected radio and form value", async () => {
    const change = vi.fn<(details: { value: string | null }) => void>();
    const screen = render(() => (
      <SegmentGroup
        aria-label="View"
        defaultValue="list"
        name="view"
        onValueChange={change}
      >
        <SegmentGroupItem value="list">
          <SegmentGroupItemText>List</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem value="grid">
          <SegmentGroupItemText>Grid</SegmentGroupItemText>
        </SegmentGroupItem>
      </SegmentGroup>
    ));

    expect(
      screen
        .getByRole("radiogroup", { name: "View" })
        .getAttribute("aria-label"),
    ).toBe("View");
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "List" }).checked,
    ).toBe(true);

    fireEvent.click(screen.getByText("Grid"));

    await vi.waitFor(() => {
      expect(
        screen.getByRole<HTMLInputElement>("radio", { name: "Grid" }).checked,
      ).toBe(true);
    });

    expect(change).toHaveBeenCalledWith({ value: "grid" });
    expect(
      screen.container.querySelector<HTMLInputElement>(
        'input[name="view"]:checked',
      )?.value,
    ).toBe("grid");
  });

  it("supports underline, vertical orientation and a disabled icon-only segment", () => {
    const screen = render(() => (
      <SegmentGroup
        aria-label="Alignment"
        defaultValue="start"
        orientation="vertical"
        variant="underline"
      >
        <SegmentGroupItem aria-label="Start" value="start">
          S
        </SegmentGroupItem>
        <SegmentGroupItem aria-label="End" disabled value="end">
          E
        </SegmentGroupItem>
      </SegmentGroup>
    ));
    const group = screen.getByRole("radiogroup", { name: "Alignment" });

    expect(group.dataset["variant"]).toBe("underline");
    expect(group.dataset["orientation"]).toBe("vertical");
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "Start" }).checked,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "End" }).disabled,
    ).toBe(true);
    expect(
      screen.container.querySelector('[data-slot="segment-group-indicator"]'),
    ).not.toBeNull();
  });

  it("moves the choice with arrow keys, skipping a disabled segment", async () => {
    const screen = render(() => (
      <SegmentGroup aria-label="View" defaultValue="table">
        <SegmentGroupItem value="table">
          <SegmentGroupItemText>Top table</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem disabled value="flame">
          <SegmentGroupItemText>Flame graph</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem value="both">
          <SegmentGroupItemText>Both</SegmentGroupItemText>
        </SegmentGroupItem>
      </SegmentGroup>
    ));
    const table = screen.getByRole<HTMLInputElement>("radio", {
      name: "Top table",
    });
    const both = screen.getByRole<HTMLInputElement>("radio", { name: "Both" });
    table.focus();

    await userEvent.keyboard("{ArrowRight}");

    await vi.waitFor(() => {
      expect(both.checked).toBe(true);
      expect(both.closest("label")?.dataset["checked"]).toBe("");
    });

    expect(document.activeElement).toBe(both);
  });

  it("follows a controlled value and reports changes to its owner", async () => {
    const screen = render(() => <ControlledViews />);

    expect(
      screen.getByRole<HTMLInputElement>("radio", { name: "Flame graph" })
        .checked,
    ).toBe(true);

    fireEvent.click(screen.getByText("Top table"));

    await vi.waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("table");
      expect(
        screen.getByRole<HTMLInputElement>("radio", { name: "Top table" })
          .checked,
      ).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: "Show both" }));

    await vi.waitFor(() => {
      expect(
        screen.getByRole<HTMLInputElement>("radio", { name: "Both" }).checked,
      ).toBe(true);
    });
  });

  it("disables every segment when the group is disabled", () => {
    const screen = render(() => (
      <SegmentGroup aria-label="View" defaultValue="table" disabled>
        <For each={VIEWS}>
          {(option) => (
            <SegmentGroupItem value={option.value}>
              <SegmentGroupItemText>{option.label}</SegmentGroupItemText>
            </SegmentGroupItem>
          )}
        </For>
      </SegmentGroup>
    ));

    expect(
      screen
        .getAllByRole<HTMLInputElement>("radio")
        .map((radio) => radio.disabled),
    ).toStrictEqual([true, true, true]);
  });

  it("moves the indicator under the checked segment", async () => {
    const screen = render(() => (
      <SegmentGroup aria-label="View" defaultValue="table">
        <For each={VIEWS}>
          {(option) => (
            <SegmentGroupItem class="px-4 py-2" value={option.value}>
              <SegmentGroupItemText>{option.label}</SegmentGroupItemText>
            </SegmentGroupItem>
          )}
        </For>
      </SegmentGroup>
    ));
    const indicator = screen.container.querySelector<HTMLElement>(
      '[data-slot="segment-group-indicator"]',
    );
    const both = screen.getByText("Both").closest("label");

    fireEvent.click(screen.getByText("Both"));

    await vi.waitFor(() => {
      expect(indicator?.style.getPropertyValue("--left")).toBe(
        `${String(both?.offsetLeft)}px`,
      );
    });
  });
});

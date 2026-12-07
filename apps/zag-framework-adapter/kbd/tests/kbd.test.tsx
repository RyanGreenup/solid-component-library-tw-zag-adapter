import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Kbd, KbdGroup } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("kbd", () => {
  afterEach(cleanup);

  it("renders key semantics and distinguishes the outline variant", () => {
    const screen = render(() => (
      <>
        <Kbd>Enter</Kbd>
        <Kbd variant="outline">Escape</Kbd>
      </>
    ));

    expect(screen.getByText("Enter").tagName).toBe("KBD");
    expect(screen.getByText("Enter").classList.contains("border")).toBe(false);
    expect(screen.getByText("Escape").classList.contains("border")).toBe(true);
  });

  it("preserves chord order in RTL contexts and allows an explicit direction", () => {
    const screen = render(() => (
      <div dir="rtl">
        <KbdGroup aria-label="Shortcut">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
        <KbdGroup aria-label="Override" dir="rtl">
          <Kbd>Shift</Kbd>
        </KbdGroup>
      </div>
    ));

    expect(screen.getByLabelText("Shortcut").dir).toBe("ltr");
    expect(screen.getByLabelText("Shortcut").textContent).toBe("CtrlK");
    expect(screen.getByLabelText("Override").dir).toBe("rtl");
  });

  it("exposes slot and variant hooks and updates the variant reactively", () => {
    const screen = render(() => {
      const [variant, setVariant] = createSignal<"default" | "outline">(
        "default",
      );
      return (
        <>
          <button
            onClick={() => {
              setVariant("outline");
            }}
            type="button"
          >
            Outline
          </button>
          <KbdGroup aria-label="Chord">
            <Kbd class="extra" variant={variant()}>
              K
            </Kbd>
          </KbdGroup>
        </>
      );
    });
    const key = screen.getByText("K");

    expect(screen.getByLabelText("Chord").dataset["slot"]).toBe("kbd-group");
    expect([key.dataset["slot"], key.dataset["variant"]]).toStrictEqual([
      "kbd",
      "default",
    ]);
    expect(key.classList.contains("extra")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Outline" }));
    flush();

    expect(key.dataset["variant"]).toBe("outline");
    expect(key.classList.contains("border")).toBe(true);
  });
});

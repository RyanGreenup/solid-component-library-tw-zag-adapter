/**
 * The adapter with a real Zag machine and a real element: the toy machine in
 * the contract has no DOM, so this is where the prop getters, `normalizeProps`
 * and a JSX spread meet.
 */
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { Toggle } from "./fixtures/toggle.js";
import { settle, withoutDiagnostics } from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

describe("toggle on createZag", () => {
  it("uncontrolled: a click presses it and reports the change", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("toggle: uncontrolled", async () => {
      const onPressedChange = vi.fn<(pressed: boolean) => void>();
      const { unmount } = render(() => (
        <Toggle onPressedChange={onPressedChange}>Bold</Toggle>
      ));
      await settle();
      const button = screen.getByRole("button", { name: "Bold" });

      expect(button.getAttribute("aria-pressed")).toBe("false");

      fireEvent.click(button);
      await settle();

      expect(button.getAttribute("aria-pressed")).toBe("true");
      expect(onPressedChange.mock.calls).toStrictEqual([[true]]);

      unmount();
    });
  });

  it("controlled: the button follows the parent, not the click", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("toggle: controlled", async () => {
      const [pressed, setPressed] = createSignal(false);
      const { unmount } = render(() => (
        <Toggle pressed={pressed()}>Bold</Toggle>
      ));
      await settle();
      const button = screen.getByRole("button", { name: "Bold" });
      fireEvent.click(button);
      await settle();

      expect(button.getAttribute("aria-pressed")).toBe("false");

      setPressed(true);
      // One flush and no waiting: a real machine's `connect` reaches the live
      // props too, all the way to the element.
      flush();

      expect(button.getAttribute("aria-pressed")).toBe("true");

      unmount();
    });
  });
});

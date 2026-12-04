/**
 * The number input in Chromium, ported from nov-14's `ui-number-input` tests:
 * the buttons, typing, the arrow keys, the bounds and form submission.
 */
import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  NumberInput,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputScrubber,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/**
 * Press a stepper button the way a mouse does.
 *
 * @param element - The button.
 */
const pressTrigger = (element: HTMLElement): void => {
  fireEvent.pointerDown(element, { button: 0, pointerType: "mouse" });
  fireEvent.pointerUp(element, { button: 0, pointerType: "mouse" });
};

describe("number-input", () => {
  afterEach(cleanup);

  it("increments and decrements the submitted quantity", async () => {
    const screen = render(() => (
      <form aria-label="Order">
        <NumberInput defaultValue={2} max={5} min={0} name="quantity">
          <NumberInputScrubber>Quantity</NumberInputScrubber>
          <NumberInputGroup>
            <NumberInputDecrement />
            <NumberInputInput />
            <NumberInputIncrement />
          </NumberInputGroup>
        </NumberInput>
      </form>
    ));
    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Quantity",
    });
    pressTrigger(screen.getByRole("button", { name: "Increment" }));
    await vi.waitFor(() => {
      expect(input.value).toBe("3");
    });
    pressTrigger(screen.getByRole("button", { name: "Decrement" }));
    await vi.waitFor(() => {
      expect(input.value).toBe("2");
    });

    expect(
      new FormData(screen.getByRole<HTMLFormElement>("form")).get("quantity"),
    ).toBe("2");
  });

  it("accepts typed values and keyboard stepping", async () => {
    const screen = render(() => (
      <NumberInput defaultValue={2} step={2}>
        <NumberInputGroup>
          <NumberInputInput aria-label="Quantity" />
        </NumberInputGroup>
      </NumberInput>
    ));
    const input = screen.getByRole<HTMLInputElement>("textbox");
    input.focus();
    fireEvent.input(input, { target: { value: "6" } });
    await vi.waitFor(() => {
      expect(input.value).toBe("6");
    });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    await vi.waitFor(() => {
      expect(input.value).toBe("8");
    });

    expect(input.dataset["slot"]).toBe("number-field-input");
  });

  it("disables incrementing at the upper bound", async () => {
    const screen = render(() => (
      <NumberInput defaultValue={4} max={5}>
        <NumberInputGroup>
          <NumberInputInput aria-label="Quantity" />
          <NumberInputIncrement />
        </NumberInputGroup>
      </NumberInput>
    ));
    pressTrigger(screen.getByRole("button", { name: "Increment" }));
    await vi.waitFor(() => {
      expect([
        screen.getByRole<HTMLInputElement>("textbox").value,
        screen.getByRole<HTMLButtonElement>("button", { name: "Increment" })
          .disabled,
      ]).toStrictEqual(["5", true]);
    });

    expect(
      screen.getByRole("button", { name: "Increment" }).dataset["slot"],
    ).toBe("number-field-increment");
  });
});

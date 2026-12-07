/**
 * The adapter in a real browser, for what jsdom cannot show: real keystrokes
 * into a controlled field and its caret, Tab order, and a pointer drag with
 * pointer capture. Ported from the 12-05 Playwright specs (`accordion`,
 * `number-input`, `slider`, `machine-lifetime`); the behaviour behind them is
 * covered in jsdom by the tests of the same names.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { Point } from "./support/pointer.js";

import { Accordion } from "./fixtures/accordion.js";
import { NumberInput } from "./fixtures/number-input.js";
import { Slider } from "./fixtures/slider.js";
import { settle, withoutDiagnostics } from "./support/harness.js";
import { hoverAt, pressAndHold } from "./support/pointer.js";

vi.setConfig({ testTimeout: 10_000 });

// The fixtures carry no styles. A slider maps the pointer to a value through
// the control's box, so it needs one.
const SLIDER_LAYOUT = `
  [data-slider-control] {
    position: relative; display: flex; align-items: center;
    width: 400px; height: 20px;
  }
  [data-slider-track] { flex: 1; height: 6px; }
  [data-slider-thumb] { width: 20px; height: 20px; }
`;

const QUESTIONS = ["First?", "Second?", "Third?"] as const;

/**
 * Whether each accordion item is open, in order.
 *
 * @returns One flag per item.
 */
const openState = (): boolean[] =>
  QUESTIONS.map(
    (name) =>
      screen.getByRole("button", { name }).getAttribute("aria-expanded") ===
      "true",
  );

/**
 * The first slider thumb's value.
 *
 * @returns Its `aria-valuenow`.
 */
const thumbValue = (): number =>
  Number(screen.getByRole("slider").getAttribute("aria-valuenow"));

/**
 * A point along the slider's control, at its vertical centre.
 *
 * @param fraction - How far along, from 0 (left) to 1 (right).
 * @returns The point, in the test's frame.
 */
const alongControl = (fraction: number): Point => {
  const control = document.querySelector("[data-slider-control]");
  const rect = control?.getBoundingClientRect();
  return {
    x: (rect?.left ?? 0) + (rect?.width ?? 0) * fraction,
    y: (rect?.top ?? 0) + (rect?.height ?? 0) / 2,
  };
};

interface QuantityProps {
  onChange: (next: number | null) => void;
  value: number | null;
}

/**
 * A controlled number field with the parent's value shown next to it.
 *
 * @param props - The parent's value and its setter.
 * @returns The field and the readout.
 */
const Quantity = (props: QuantityProps): JSX.Element => (
  <>
    <NumberInput
      label="Quantity"
      max={99_999}
      onValueChange={props.onChange}
      value={props.value}
    />
    <output>{String(props.value)}</output>
  </>
);

/**
 * Render a controlled field whose parent takes every change, from 5.
 *
 * @returns The field.
 */
const renderQuantity = (): HTMLInputElement => {
  const [value, setValue] = createSignal<number | null>(5);
  render(() => (
    <Quantity
      onChange={(next) => {
        setValue(next);
      }}
      value={value()}
    />
  ));
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Quantity" });
};

/**
 * Select everything in a field and type over it.
 *
 * @param input - The field.
 * @param text - What to type.
 * @returns A promise that resolves once the keys have been sent.
 */
const typeOver = async (
  input: HTMLInputElement,
  text: string,
): Promise<void> => {
  await userEvent.click(input);
  input.select();
  await userEvent.keyboard(text);
};

describe("the adapter in a browser", () => {
  beforeAll(() => {
    const style = document.createElement("style");
    style.textContent = SLIDER_LAYOUT;
    document.head.append(style);
  });

  afterEach(() => {
    cleanup();
  });

  describe("accordion in a browser", () => {
    it("is operable from the keyboard", async () => {
      expect.hasAssertions();

      await withoutDiagnostics("browser: accordion keyboard", async () => {
        render(() => (
          <Accordion
            items={QUESTIONS}
            itemTitle={(question) => question}
            itemValue={(question) => question}
          >
            {(question) => <p>{question} answered</p>}
          </Accordion>
        ));
        await settle();
        screen.getByRole("button", { name: "First?" }).focus();
        await userEvent.keyboard("{Enter}");

        await expect.poll(openState).toStrictEqual([true, false, false]);

        // Triggers are plain buttons in tab order.
        await userEvent.tab();
        await userEvent.keyboard(" ");

        await expect.poll(openState).toStrictEqual([false, true, false]);

        await userEvent.keyboard(" ");
        await userEvent.tab({ shift: true });

        await expect.poll(openState).toStrictEqual([false, false, false]);
        expect(document.activeElement?.textContent).toContain("First?");
      });
    });
  });

  describe("controlled number input in a browser", () => {
    it("keeps every character of fast typing", async () => {
      expect.hasAssertions();

      await withoutDiagnostics("browser: number input typing", async () => {
        const input = renderQuantity();
        await settle();
        // No delay between keys: each must survive the round trip.
        await typeOver(input, "12345");

        await expect.poll(() => input.value).toBe("12345");
        await expect
          .poll(() => screen.getByRole("status").textContent)
          .toBe("12345");
      });
    });

    it("keeps the caret where the user is editing", async () => {
      expect.hasAssertions();

      await withoutDiagnostics("browser: number input caret", async () => {
        const input = renderQuantity();
        await settle();
        await typeOver(input, "1234{ArrowLeft}{ArrowLeft}9");

        await expect.poll(() => input.value).toBe("12934");
        // The caret sits after the inserted digit, not at the end.
        expect(input.selectionStart).toBe(3);

        await userEvent.keyboard("{Backspace}");

        await expect.poll(() => input.value).toBe("1234");
        await expect
          .poll(() => screen.getByRole("status").textContent)
          .toBe("1234");
      });
    });
  });

  describe("slider in a browser", () => {
    it("follows a pointer drag", async () => {
      expect.hasAssertions();

      await withoutDiagnostics("browser: slider drag", async () => {
        render(() => <Slider defaultValue={[30]} label="Volume" />);
        await settle();
        const held = await pressAndHold(screen.getByRole("slider"));
        await held.moveTo(alongControl(0.75), 12);

        await expect.poll(thumbValue).toBeGreaterThan(65);
        expect(thumbValue()).toBeLessThan(85);

        await held.moveTo(
          { ...alongControl(0), x: alongControl(0).x - 50 },
          12,
        );
        await held.release();

        await expect.poll(thumbValue).toBe(0);
      });
    });

    it("keeps dragging when max changes mid-drag", async () => {
      expect.hasAssertions();

      await withoutDiagnostics("browser: slider max mid-drag", async () => {
        const [max, setMax] = createSignal(100);
        render(() => <Slider defaultValue={[30]} label="Volume" max={max()} />);
        await settle();
        const held = await pressAndHold(screen.getByRole("slider"));
        await held.moveTo(alongControl(0.5));

        await expect.poll(thumbValue).toBeCloseTo(50, -1);

        // A rebuilt machine would drop the drag here.
        setMax(200);
        flush();
        await held.moveTo(alongControl(0.75));

        await expect.poll(thumbValue).toBeCloseTo(150, -1);

        await held.release();
        const released = thumbValue();
        await hoverAt(alongControl(0.1));
        await settle();

        // Released: moving the pointer no longer moves the thumb.
        expect(thumbValue()).toBe(released);
      });
    });
  });
});

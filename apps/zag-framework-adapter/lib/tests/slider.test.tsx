/**
 * A slider on the adapter: a machine with a list value, bounds that clamp, a
 * prop that changes while it runs, and a burst of events that each depend on
 * the parent's answer to the one before.
 */
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { Slider } from "./fixtures/slider.js";
import { settle, withoutDiagnostics } from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

interface Range {
  range: () => number[];
  setRange: (next: number[]) => void;
  unmount: () => void;
}

/**
 * A thumb, by its place.
 *
 * @param index - Which thumb, from the left.
 * @returns The thumb. Throws when there is no such thumb.
 */
const thumb = (index = 0): HTMLElement => {
  const found = screen.getAllByRole("slider")[index];
  if (!found) {
    throw new Error(`no thumb ${String(index)}`);
  }
  return found;
};

/**
 * Every thumb's value, from the left.
 *
 * @returns Each thumb's `aria-valuenow`.
 */
const values = (): number[] =>
  screen
    .getAllByRole("slider")
    .map((element) => Number(element.getAttribute("aria-valuenow")));

/**
 * Focus a thumb, then send each key, settling after every one.
 *
 * @param target - The thumb.
 * @param pressed - The keys, in order.
 * @returns A promise that resolves once the last key has settled.
 */
const keys = async (
  target: HTMLElement,
  ...pressed: readonly string[]
): Promise<void> => {
  target.focus();
  await settle();
  for (const key of pressed) {
    fireEvent.keyDown(target, { key });
    // oxlint-disable-next-line no-await-in-loop -- each key must settle before the next, as a person presses them
    await settle();
  }
};

/**
 * Press each key in turn and record the first thumb's value after each.
 *
 * @param pressed - The keys, in order.
 * @returns The value after each key.
 */
const valuesAfterEach = async (
  ...pressed: readonly string[]
): Promise<number[]> => {
  const seen: number[] = [];
  for (const key of pressed) {
    // oxlint-disable-next-line no-await-in-loop -- each key must settle before the next
    await keys(thumb(), key);
    seen.push(values()[0] ?? Number.NaN);
  }
  return seen;
};

/**
 * Render a two-thumb slider whose value the parent controls, from [20, 60].
 *
 * @returns The parent's value, its setter and `unmount`.
 */
const renderRange = (): Range => {
  const [range, setRange] = createSignal([20, 60]);
  const { unmount } = render(() => (
    <Slider
      label="Price range"
      onValueChange={(next) => {
        setRange(next);
      }}
      value={range()}
    />
  ));
  return {
    range,
    setRange: (next) => {
      setRange(next);
    },
    unmount,
  };
};

describe("slider, uncontrolled", () => {
  it("moves with the keyboard and respects its bounds", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: keyboard", async () => {
      const { unmount } = render(() => (
        <Slider defaultValue={[30]} label="Volume" />
      ));
      await settle();
      const seen = await valuesAfterEach(
        "ArrowRight",
        "ArrowRight",
        "ArrowLeft",
        "End",
        "ArrowRight",
        "Home",
      );

      expect(seen).toStrictEqual([31, 32, 31, 100, 100, 0]);

      unmount();
    });
  });

  it("keeps its own value when disabled is toggled", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: disabled toggle", async () => {
      const [disabled, setDisabled] = createSignal(false);
      const { unmount } = render(() => (
        <Slider defaultValue={[30]} disabled={disabled()} label="Volume" />
      ));
      await settle();
      await keys(thumb(), ...Array.from({ length: 12 }, () => "ArrowRight"));
      setDisabled(true);
      await settle();

      // A rebuilt machine would start again from defaultValue, 30.
      expect(["disabled" in thumb().dataset, values()]).toStrictEqual([
        true,
        [42],
      ]);

      await keys(thumb(), "ArrowRight");

      expect(values()).toStrictEqual([42]);

      setDisabled(false);
      await settle();
      await keys(thumb(), "ArrowRight");

      expect(values()).toStrictEqual([43]);

      unmount();
    });
  });
});

describe("slider, controlled range", () => {
  it("reports every change to the parent", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: controlled report", async () => {
      const { range, unmount } = renderRange();
      await settle();
      await keys(thumb(0), "ArrowRight");

      expect(range()).toStrictEqual([21, 60]);
      expect(values()).toStrictEqual([21, 60]);

      unmount();
    });
  });

  it("follows the parent when it sets the value", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: controlled follow", async () => {
      const { setRange, unmount } = renderRange();
      await settle();
      setRange([10, 90]);
      await settle();

      expect(values()).toStrictEqual([10, 90]);

      unmount();
    });
  });

  it("keeps the thumbs from crossing", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: no crossing", async () => {
      const { range, unmount } = renderRange();
      await settle();
      await keys(thumb(0), "End");

      expect(range()).toStrictEqual([60, 60]);

      await keys(thumb(1), "Home");

      expect(range()).toStrictEqual([60, 60]);

      unmount();
    });
  });

  it("stays in step through a burst of key presses", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("slider: key burst", async () => {
      const { range, unmount } = renderRange();
      await settle();
      const first = thumb(0);
      await keys(first);
      // 25 presses with no settling in between: each must still see the
      // value the parent accepted for the one before.
      for (let index = 0; index < 25; index += 1) {
        fireEvent.keyDown(first, { key: "ArrowRight" });
      }
      await settle();

      expect(range()).toStrictEqual([45, 60]);
      expect(values()).toStrictEqual([45, 60]);

      unmount();
    });
  });
});

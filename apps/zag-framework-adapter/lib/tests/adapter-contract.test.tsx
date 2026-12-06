/**
 * The adapter contract: ten clauses that any Zag runtime for Solid must pass.
 * The contract is the spec for `createZag` (see notes.md, principle 5).
 *
 * Every adapter in `adapters` runs the same clauses. To compare against the
 * official adapter, add `@zag-js/solid` as a dev dependency, wrap its
 * `useMachine` in the `createZag` signature, and add it to the list. Assert
 * its known gaps instead of skipping them, so that an upstream fix turns the
 * assertion red.
 *
 * Clauses 3 and 5 are written out below as the pattern: one through a
 * rendered component and one through the hook. They are skipped until
 * `createZag` has a body. The lint config forbids placeholder tests, so the
 * other eight are listed here and are still to be written:
 *
 *  1. builds the machine once: its state survives a prop change;
 *  2. tells the running machine when a prop it watches changes;
 *  3. uncontrolled: starts from the default, owns its value, reports changes;
 *  4. controlled: a change the parent ignores does not stick;
 *  5. controlled: a value the parent sets shows in the same flush;
 *  6. controlled: events sent in one task each see the parent answer;
 *  7. a prop that is still loading suspends the API, then lands;
 *  8. stops the machine on disposal;
 *  9. re-runs only the readers of what changed;
 * 10. gives each instance its own id and its own state.
 */
import {
  fireEvent,
  render,
  renderHook,
  screen,
} from "@solidjs/testing-library";
import { connect, machine } from "@zag-js/toggle";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { createZag } from "../src/index.js";
import { Toggle } from "./toggle.fixture.js";

vi.setConfig({ testTimeout: 5000 });

const adapters = [["vanilla", createZag]] as const;

/**
 * Let the machine's queued microtasks (start, send, publish) run.
 *
 * @returns A promise that resolves once the queue has drained.
 */
const settle = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

describe.each(adapters)("adapter contract: %s", (_name, adapt) => {
  // Skipped: createZag is not implemented yet.
  it.skip("uncontrolled: starts from the default, owns its value, reports changes", async () => {
    expect.hasAssertions();

    const onPressedChange = vi.fn<(pressed: boolean) => void>();
    render(() => <Toggle onPressedChange={onPressedChange}>Bold</Toggle>);
    await settle();
    const button = screen.getByRole("button", { name: "Bold" });

    expect(button.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(button);
    await settle();

    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  // Skipped: createZag is not implemented yet.
  it.skip("controlled: a value the parent sets shows in the same flush", () => {
    expect.hasAssertions();

    const [pressed, setPressed] = createSignal(false);
    const { result: api } = renderHook(() =>
      adapt(machine, connect, () => ({ pressed: pressed() })),
    );

    expect(api.pressed).toBe(false);

    setPressed(true);
    flush();

    // No await: the value must not arrive one frame late.
    expect(api.pressed).toBe(true);
  });
});

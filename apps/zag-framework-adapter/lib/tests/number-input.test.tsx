/**
 * A controlled number field on the adapter, with a parent that answers
 * through Solid's own async tools. The adapter flushes Solid after every
 * callback the machine calls (`flushIfIdle` in `src/vanilla.ts`), so the
 * machine sees the parent's answer before it carries on. These tests are the
 * evidence for that flush, and they check that flushing in the middle of a
 * machine transition leaves the parent's transition, its optimistic value
 * and its `<Loading>` boundary undisturbed.
 *
 * Typing and the caret need real keystrokes: `machines.browser.test.tsx`.
 */
import type { JSX } from "@solidjs/web";

import { fireEvent, render, screen } from "@solidjs/testing-library";
import {
  action,
  createOptimistic,
  createSignal,
  Loading,
  refresh,
} from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { Deferred, Pending } from "./support/harness.js";

import { NumberInput } from "./fixtures/number-input.js";
import {
  deferred,
  pending,
  settle,
  withoutDiagnostics,
} from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

type Value = number | null;

interface Save {
  call: Pending;
  value: Value;
}

/**
 * Focus the field, then send each key, settling after every one.
 *
 * @param input - The field.
 * @param pressed - The keys, in order.
 * @returns A promise that resolves once the last key has settled.
 */
const keys = async (
  input: HTMLElement,
  ...pressed: readonly string[]
): Promise<void> => {
  input.focus();
  await settle();
  for (const key of pressed) {
    fireEvent.keyDown(input, { key });
    // oxlint-disable-next-line no-await-in-loop -- each key must settle before the next, as a person types
    await settle();
  }
};

/**
 * Type `text` one character at a time, with no settling in between.
 *
 * @param input - The field.
 * @param text - What to type.
 */
const typeBurst = (input: HTMLInputElement, text: string): void => {
  for (const char of text) {
    input.value += char;
    input.setSelectionRange(input.value.length, input.value.length);
    fireEvent.input(input);
  }
};

/**
 * Empty the field, as selecting all and deleting does.
 *
 * @param input - The field.
 * @returns A promise that resolves once the edit has settled.
 */
const clear = async (input: HTMLInputElement): Promise<void> => {
  input.focus();
  await settle();
  input.value = "";
  fireEvent.input(input);
  await settle();
};

/**
 * A save that waits for the test: `saves[n]` is the n-th call.
 *
 * @returns The calls so far, and the save function.
 */
const manualSave = (): {
  save: (value: Value) => Promise<void>;
  saves: Save[];
} => {
  const saves: Save[] = [];
  const save = async (value: Value): Promise<void> => {
    const call = pending();
    saves.push({ call, value });
    await call.promise;
  };
  return { save, saves };
};

/**
 * A load that waits for the test: `loads[n]` is the n-th call.
 *
 * @returns The calls so far, and the load function.
 */
const manualLoad = (): {
  load: () => Promise<Value>;
  loads: Deferred<Value>[];
} => {
  const loads: Deferred<Value>[] = [];
  const load = (): Promise<Value> => {
    const call = deferred<Value>();
    loads.push(call);
    return call.promise;
  };
  return { load, loads };
};

/**
 * Let each save land on its own, in order, settling after each. The server
 * stores each one, and each then re-reads it.
 *
 * @param saves - The saves, oldest first.
 * @returns The value the server holds afterwards.
 */
const landEach = async (saves: readonly Save[]): Promise<Value> => {
  let stored: Value = 5;
  for (const entry of saves) {
    stored = entry.value;
    entry.call.resolve();
    // oxlint-disable-next-line no-await-in-loop -- each save lands on its own, in order
    await settle();
  }
  return stored;
};

/**
 * The field, found by its label.
 *
 * @param name - The label.
 * @returns The input element.
 */
const field = (name: string): HTMLInputElement =>
  screen.getByRole<HTMLInputElement>("textbox", { name });

describe("number input, uncontrolled", () => {
  it("steps with the arrow keys and the step buttons", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("number input: uncontrolled", async () => {
      const { unmount } = render(() => (
        <NumberInput defaultValue={2} label="Seats" max={99_999} min={0} />
      ));
      await settle();
      const input = field("Seats");
      await keys(input, "ArrowUp", "ArrowUp");

      expect(input.value).toBe("4");

      await keys(input, "ArrowDown");

      expect(input.value).toBe("3");

      // The step buttons act on pointer down, as Zag binds them.
      const decrease = screen.getByRole("button", { name: "decrease value" });
      fireEvent.pointerDown(decrease, { button: 0, pointerType: "mouse" });
      await settle();
      fireEvent.pointerUp(decrease, { button: 0, pointerType: "mouse" });
      await settle();

      expect(input.value).toBe("2");

      unmount();
    });
  });
});

describe("number input, controlled", () => {
  it("follows the parent, also while focused", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("number input: controlled", async () => {
      const [quantity, setQuantity] = createSignal<Value>(5);
      const reported: Value[] = [];
      const { unmount } = render(() => (
        <NumberInput
          label="Quantity"
          max={99_999}
          onValueChange={(next) => {
            reported.push(next);
            setQuantity(next);
          }}
          value={quantity()}
        />
      ));
      await settle();
      const input = field("Quantity");
      await keys(input, "ArrowUp");

      expect(input.value).toBe("6");

      setQuantity(50);
      await settle();

      expect(input.value).toBe("50");

      await keys(input, "ArrowDown");

      expect(input.value).toBe("49");
      expect(reported).toStrictEqual([6, 49]);

      unmount();
    });
  });
});

interface TransitionParentProps {
  save: (value: Value) => Promise<void>;
}

/**
 * A parent that saves each change somewhere slow: through an action (a
 * transition), shown at once through an optimistic overlay, committed only
 * when the save resolves.
 *
 * @param props - The save.
 * @returns The field and a status line.
 */
const TransitionParent = (props: TransitionParentProps): JSX.Element => {
  const [saved, setSaved] = createSignal<Value>(5);
  const [shown, setShown] = createOptimistic(() => saved());
  const [error, setError] = createSignal("");
  const change = action(function* change(next: Value) {
    setShown(next);
    try {
      yield props.save(next);
      setSaved(next);
      setError("");
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : String(error_));
    }
  });
  return (
    <>
      <NumberInput
        label="Quantity"
        max={99_999}
        onValueChange={change}
        value={shown()}
      />
      <output>{error() || `saved ${String(saved())}`}</output>
    </>
  );
};

describe("number input, controlled through a transition", () => {
  it("keeps every character of a typing burst while saves are in flight", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("number input: transition", async () => {
      const { save, saves } = manualSave();
      const { unmount } = render(() => <TransitionParent save={save} />);
      await settle();
      const input = field("Quantity");
      await clear(input);
      typeBurst(input, "123");
      await settle();

      // Shown at once, while every save is still pending.
      expect([
        input.value,
        screen.getByRole("status").textContent,
      ]).toStrictEqual(["123", "saved 5"]);

      for (const { call } of saves) {
        call.resolve();
      }
      await settle();

      expect([
        input.value,
        screen.getByRole("status").textContent,
      ]).toStrictEqual(["123", "saved 123"]);
      expect(saves.map((entry) => entry.value)).toStrictEqual([
        // oxlint-disable-next-line unicorn/no-null -- Zag reports an empty field as null
        null,
        1,
        12,
        123,
      ]);

      // Still steps from the committed value.
      fireEvent.keyDown(input, { key: "ArrowUp" });
      await settle();
      saves.at(-1)?.call.resolve();
      await settle();

      expect([
        input.value,
        screen.getByRole("status").textContent,
      ]).toStrictEqual(["124", "saved 124"]);

      unmount();
    });
  });

  it("reverts to the saved value when the save fails", async () => {
    expect.hasAssertions();

    // The revert is the behaviour under test.
    await withoutDiagnostics(
      "number input: transition rejected",
      async () => {
        const { save, saves } = manualSave();
        const { unmount } = render(() => <TransitionParent save={save} />);
        await settle();
        const input = field("Quantity");
        await keys(input, "ArrowUp");

        expect(input.value).toBe("6");

        saves[0]?.call.reject(new Error("Out of stock"));
        await settle();

        expect(screen.getByRole("status").textContent).toBe("Out of stock");
        expect(input.value).toBe("5");

        unmount();
      },
      ["OPTIMISTIC_REVERTED"],
    );
  });
});

interface ServerParentProps {
  load: () => Promise<Value>;
  save: (value: Value) => Promise<void>;
}

/**
 * A parent whose value is read from a server under `<Loading>`, written
 * through an action, and re-read once the latest save lands. Re-reading after
 * every save would start a fetch per keystroke and throw all but the last
 * away (Solid reports that as ABANDONED_FLIGHTS).
 *
 * @param props - The server.
 * @returns The field, inside a loading boundary.
 */
const ServerParent = (props: ServerParentProps): JSX.Element => {
  const [value, setValue] = createOptimistic(props.load);
  let latest = 0;
  const change = action(function* change(next: Value) {
    latest += 1;
    const edit = latest;
    setValue(next);
    yield props.save(next);
    if (edit === latest) {
      // oxlint-disable-next-line typescript/no-floating-promises -- the re-read lands through <Loading>; the action does not wait for it
      refresh(value);
    }
  });
  return (
    <Loading fallback={<p>Loading quantity...</p>}>
      <NumberInput
        label="Quantity"
        max={99_999}
        onValueChange={change}
        value={value()}
      />
    </Loading>
  );
};

describe("number input, controlled by async server state", () => {
  it("loads, then keeps a typing burst through saves and refetches", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("number input: server", async () => {
      const { save, saves } = manualSave();
      const { load, loads } = manualLoad();
      const { unmount } = render(() => (
        <ServerParent load={load} save={save} />
      ));
      await settle();

      expect(screen.queryByText("Loading quantity...")).not.toBeNull();

      loads[0]?.resolve(5);
      await settle();
      const input = field("Quantity");
      await clear(input);
      typeBurst(input, "123");
      await settle();
      const stored = await landEach(saves);

      // One re-read, for the last save only.
      expect(loads).toHaveLength(2);

      loads[1]?.resolve(stored);
      await settle();

      expect(input.value).toBe("123");
      expect(screen.queryByText("Loading quantity...")).toBeNull();

      unmount();
    });
  });
});

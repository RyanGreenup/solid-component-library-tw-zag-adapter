/**
 * The adapter contract: eleven clauses that any Zag runtime for Solid must pass.
 * The contract is the spec for `createZag` (see notes.md, principle 5).
 *
 * Both adapters run the same clauses: the vanilla one this library exports,
 * and the official `@zag-js/solid` one (tests/support/official.ts), kept for
 * comparison. The official adapter's gaps are asserted, not skipped, so an
 * upstream fix turns its test red and the entry cannot go stale.
 */

/* oxlint-disable vitest/no-standalone-expect -- every scenario in CONTRACT runs inside an `it`, through runClause */
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/testing-library";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { CreateZag, KnownDiagnostic } from "./support/harness.js";
import type { CounterProps } from "./support/toy-machine.js";

import { createZag as vanilla } from "../src/index.js";
import {
  createCounterProbe,
  deferred,
  settle,
  withoutDiagnostics,
} from "./support/harness.js";
import { createZag as official } from "./support/official.js";
import { connect, machine } from "./support/toy-machine.js";

vi.setConfig({ testTimeout: 5000 });

type ValueChange = NonNullable<CounterProps["onValueChange"]>;
type Scenario = (adapt: CreateZag) => Promise<void>;

/**
 * What `createZag` promises, whichever Zag runtime is behind it. Each entry
 * is one clause: its name, and a scenario that holds if the clause does.
 */
const CONTRACT = {
  "a prop that is still loading suspends the API, then lands": async (
    adapt,
  ) => {
    const server = deferred<number>();
    const Readout = (): JSX.Element => {
      const loaded = createMemo(() => server.promise);
      const api = adapt(machine, connect, () => ({ value: loaded() }));
      return <output>{api.value}</output>;
    };
    const view = render(() => (
      <Loading fallback={<p>Loading...</p>}>
        <Readout />
      </Loading>
    ));
    await settle();

    expect(view.queryByText("Loading...")).not.toBeNull();

    server.resolve(4);
    await settle();

    expect(view.queryByText("Loading...")).toBeNull();
    expect(view.queryByRole("status")?.textContent).toBe("4");

    view.unmount();
  },

  "an API method that reads props works before the machine starts": async (
    adapt,
  ) => {
    // What a component does when it calls the API from its setup code: the
    // first render has not committed, so the machine has not started.
    const { api, dispose } = createCounterProbe(adapt, () => ({
      max: 3,
      value: 3,
    }));

    expect(api.isAtMax()).toBe(true);

    await settle();

    expect(api.isAtMax()).toBe(true);

    dispose();
  },

  "builds the machine once: its state survives a prop change": async (
    adapt,
  ) => {
    const [disabled, setDisabled] = createSignal(false);
    const { api, dispose, seen } = createCounterProbe(adapt, () => ({
      defaultValue: 3,
      disabled: disabled(),
    }));
    await settle();
    api.increment();
    api.increment();
    await settle();

    expect(api.value).toBe(5);

    setDisabled(true);
    await settle();

    // A rebuilt machine would start again from defaultValue, 3.
    expect(api.value).toBe(5);
    expect(api.disabled).toBe(true);

    api.increment();
    await settle();

    expect(api.value).toBe(5);

    setDisabled(false);
    await settle();
    api.increment();
    await settle();

    // Two increments in one task reach a reader as one update.
    expect(seen.value).toStrictEqual([3, 5, 6]);

    dispose();
  },

  "controlled: a change the parent ignores does not stick": async (adapt) => {
    const onValueChange = vi.fn<ValueChange>();
    const { api, dispose, seen } = createCounterProbe(adapt, () => ({
      onValueChange,
      value: 1,
    }));
    await settle();
    api.increment();
    await settle();

    // The machine asked; the parent did not answer.
    expect(onValueChange.mock.calls).toStrictEqual([[{ value: 2 }]]);
    expect(api.value).toBe(1);
    expect(seen.value).toStrictEqual([1]);

    dispose();
  },

  "controlled: a value the parent sets shows in the same flush": async (
    adapt,
  ) => {
    const [value, setValue] = createSignal(1);
    const { api, dispose, seen } = createCounterProbe(adapt, () => ({
      value: value(),
    }));
    await settle();
    setValue(7);
    // One flush and no waiting: the API is derived from the props, not copied
    // from them by the machine a tick later.
    flush();

    expect(api.value).toBe(7);
    // Through Zag's `computed` as well as through a direct prop read.
    expect(api.remaining).toBe(93);
    expect(seen.value).toStrictEqual([1, 7]);

    // And the machine works from the new value.
    await settle();
    api.increment();
    await settle();

    expect(seen.value).toStrictEqual([1, 7]);

    dispose();
  },

  "controlled: events sent in one task each see the parent answer": async (
    adapt,
  ) => {
    const [value, setValue] = createSignal(0);
    const onValueChange = vi.fn<ValueChange>((details) => {
      setValue(details.value);
    });
    const { api, dispose } = createCounterProbe(adapt, () => ({
      onValueChange,
      value: value(),
    }));
    await settle();
    // No waiting in between, like keystrokes in a controlled text field. If
    // the machine handled the second event before it saw the parent's answer
    // to the first, it would count from the old value and lose an increment.
    api.increment();
    api.increment();
    api.increment();
    await settle();

    expect(onValueChange.mock.calls).toStrictEqual([
      [{ value: 1 }],
      [{ value: 2 }],
      [{ value: 3 }],
    ]);
    expect(api.value).toBe(3);

    dispose();
  },

  "gives each instance its own id and its own state": async (adapt) => {
    const first = createCounterProbe(adapt, () => ({}));
    const second = createCounterProbe(adapt, () => ({}));
    await settle();

    expect(first.api.id).toStrictEqual(expect.any(String));
    expect(second.api.id).toStrictEqual(expect.any(String));
    expect(first.api.id).not.toBe(second.api.id);

    first.api.increment();
    await settle();

    expect(first.seen.value).toStrictEqual([0, 1]);
    expect(second.seen.value).toStrictEqual([0]);

    first.dispose();
    second.dispose();
  },

  "re-runs only the readers of what changed": async (adapt) => {
    const [disabled, setDisabled] = createSignal(false);
    const { api, dispose, runs } = createCounterProbe(adapt, () => ({
      disabled: disabled(),
    }));
    await settle();
    const mounted = { ...runs };
    api.increment();
    await settle();

    expect(runs).toStrictEqual({ ...mounted, value: mounted.value + 1 });

    setDisabled(true);
    await settle();

    expect(runs).toStrictEqual({
      ...mounted,
      disabled: mounted.disabled + 1,
      value: mounted.value + 1,
    });

    dispose();
  },

  "stops the machine on disposal": async (adapt) => {
    const onValueChange = vi.fn<ValueChange>();
    const { api, dispose, seen } = createCounterProbe(adapt, () => ({
      onValueChange,
    }));
    await settle();
    api.increment();
    await settle();

    expect(onValueChange).toHaveBeenCalledOnce();

    dispose();
    api.increment();
    api.setValue(50);
    await settle();

    expect(onValueChange).toHaveBeenCalledOnce();
    expect(seen.value).toStrictEqual([0, 1]);
  },

  "tells the running machine when a prop it watches changes": async (adapt) => {
    const [max, setMax] = createSignal(100);
    const onValueChange = vi.fn<ValueChange>();
    const { api, dispose, seen } = createCounterProbe(adapt, () => ({
      defaultValue: 8,
      max: max(),
      onValueChange,
    }));
    await settle();
    setMax(5);
    await settle();

    expect(api.max).toBe(5);
    // The machine's own watcher pulled the value down to the new bound.
    expect(seen.value).toStrictEqual([8, 5]);
    expect(onValueChange.mock.calls).toStrictEqual([[{ value: 5 }]]);

    dispose();
  },

  "uncontrolled: starts from the default, owns its value, reports changes":
    async (adapt) => {
      const onValueChange = vi.fn<ValueChange>();
      const { api, dispose, seen } = createCounterProbe(adapt, () => ({
        defaultValue: 2,
        onValueChange,
      }));
      await settle();

      expect(api.value).toBe(2);

      api.increment();
      await settle();
      api.setValue(9);
      await settle();

      expect(seen.value).toStrictEqual([2, 3, 9]);
      expect(onValueChange.mock.calls).toStrictEqual([
        [{ value: 3 }],
        [{ value: 9 }],
      ]);

      dispose();
    },
} satisfies Record<string, Scenario>;

type Clause = keyof typeof CONTRACT;

/**
 * A clause an adapter is known not to meet. Gaps are asserted, not skipped:
 * when one is fixed its test goes red, so the entry cannot outlive the gap.
 */
type Gap =
  | { code: KnownDiagnostic; kind: "diagnostic"; reason: string }
  | { kind: "fails"; reason: string };

interface Adapter {
  createZag: CreateZag;
  gaps: Partial<Record<Clause, Gap>>;
  name: string;
}

// Typing `createZag` as `CreateZag` is itself a clause: an adapter whose
// signature drifts stops compiling here.
const ADAPTERS: Adapter[] = [
  { createZag: vanilla, gaps: {}, name: "vanilla" },
  {
    createZag: official,
    gaps: {
      "controlled: events sent in one task each see the parent answer": {
        kind: "fails",
        reason:
          "@zag-js/solid 2.0.0-next.4 handles each event on a microtask and reads " +
          "the controlled value from a memo. The parent answer to the first event " +
          "is not flushed before the second runs, so every event counts from the " +
          "value the task started with. src/vanilla.ts flushes after each callback.",
      },
      "tells the running machine when a prop it watches changes": {
        code: "EFFECT_RELAY_TEAR",
        kind: "diagnostic",
        reason:
          "@zag-js/solid 2.0.0-next.4 runs a watcher from an effect, which then " +
          "writes the signal behind the value. Readers see one frame with the new " +
          "prop and the old value before the value follows.",
      },
    },
    name: "official",
  },
];

// The filter is always true. It is there to narrow `string` to `Clause`
// without a type assertion.
const CLAUSES = Object.keys(CONTRACT).filter(
  (clause): clause is Clause => clause in CONTRACT,
);

/**
 * List the clauses an adapter is expected to pass, or to fail.
 *
 * @param adapter - The adapter.
 * @param failing - Whether to list the clauses declared as failing.
 * @returns The clause names.
 */
const clausesOf = (adapter: Adapter, failing: boolean): Clause[] =>
  CLAUSES.filter(
    (clause) => (adapter.gaps[clause]?.kind === "fails") === failing,
  );

/**
 * Run one clause under the diagnostics guard, so none can forget it.
 *
 * @param adapter - The adapter under test.
 * @param clause - The clause to run.
 * @returns A promise that rejects if the clause, or the guard, fails.
 */
const runClause = async (adapter: Adapter, clause: Clause): Promise<void> => {
  const gap = adapter.gaps[clause];
  await withoutDiagnostics(
    `${adapter.name}: ${clause}`,
    () => CONTRACT[clause](adapter.createZag),
    gap?.kind === "diagnostic" ? [gap.code] : [],
  );
};

describe.each(ADAPTERS)("createZag contract: $name", (adapter) => {
  it.each(clausesOf(adapter, false))("%s", async (clause) => {
    expect.hasAssertions();

    await runClause(adapter, clause);
  });

  it.fails.each(clausesOf(adapter, true))("known gap: %s", async (clause) => {
    expect.hasAssertions();

    await runClause(adapter, clause);
  });
});

import type { DiagnosticCode, DiagnosticsArtifact } from "@solidjs/diagnostics";
import type { Accessor } from "solid-js";

import {
  captureArtifact,
  expectDiagnostic,
  expectNoDiagnostics,
} from "@solidjs/diagnostics";
import { fireEvent } from "@solidjs/testing-library";
import { createEffect, createRoot, flush } from "solid-js";

import type { createZag } from "../../src/index.js";
import type { CounterApi, CounterProps } from "./toy-machine.js";

import { connect, machine } from "./toy-machine.js";

/** The signature every adapter must have. `src/vanilla.ts` defines it. */
type CreateZag = typeof createZag;

/** The API properties a probe watches: the data ones, not the methods. */
type Watched = "disabled" | "max" | "value";

interface CounterProbe {
  api: CounterApi;
  dispose: () => void;
  /** How many times the reader of each property has run. */
  runs: Record<Watched, number>;
  /** Every value each property has shown to a reader, oldest first. */
  seen: { [K in Watched]: CounterApi[K][] };
}

interface Deferred<T> {
  promise: Promise<T>;
  reject: (reason: Error) => void;
  resolve: (value: T) => void;
}

/** A call the test finishes by hand, with no value to give. */
interface Pending {
  promise: Promise<unknown>;
  reject: (reason: Error) => void;
  resolve: () => void;
}

/**
 * Wait one timer tick. Written out rather than taken from Node, so the browser
 * tests can use this file too.
 *
 * @returns A promise that resolves on the next tick.
 */
const nextTick = async (): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- setTimeout has no promise form in the browser
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
};

/**
 * Let a machine finish what it started, then apply Solid's batched updates. A
 * machine handles events and publishes on microtasks, so nothing it does is
 * visible until they drain.
 *
 * @returns A promise that resolves once both have settled.
 */
const settle = async (): Promise<void> => {
  flush();
  await nextTick();
  flush();
};

/**
 * Wait for the next animation frame.
 *
 * @returns A promise that resolves when the frame runs.
 */
const nextFrame = async (): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- requestAnimationFrame has no promise form
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

/**
 * `settle()`, then two animation frames, then `settle()` again. Some machines
 * finish on a frame, not a microtask: presence waits one to see whether an
 * exit animation started.
 *
 * @returns A promise that resolves once the frames have run.
 */
const settleFrames = async (): Promise<void> => {
  await settle();
  await nextFrame();
  await nextFrame();
  await settle();
};

/**
 * Make a promise the test settles by hand.
 *
 * @returns The promise, its `resolve` and its `reject`.
 */
const deferred = <T>(): Deferred<T> => {
  const holder: Partial<Omit<Deferred<T>, "promise">> = {};
  // oxlint-disable-next-line promise/avoid-new -- the test settles this by hand; Promise.withResolvers is not in the ES2022 lib
  const promise = new Promise<T>((resolve, reject) => {
    holder.resolve = resolve;
    holder.reject = reject;
  });
  return {
    promise,
    reject: (reason) => {
      holder.reject?.(reason);
    },
    resolve: (value) => {
      holder.resolve?.(value);
    },
  };
};

/**
 * Make a call the test finishes by hand, such as a save that returns nothing.
 *
 * @returns The promise, its `resolve` and its `reject`.
 */
const pending = (): Pending => {
  const call = deferred<boolean>();
  return {
    promise: call.promise,
    reject: call.reject,
    resolve: () => {
      call.resolve(true);
    },
  };
};

/**
 * Focus an element and click it, settling after each, as a person pressing it
 * would. A machine that tracks focus sees the focus before the click.
 *
 * @param element - What to press.
 * @returns A promise that resolves once the press has settled.
 */
const press = async (element: HTMLElement): Promise<void> => {
  element.focus();
  await settle();
  fireEvent.click(element);
  await settle();
};

/**
 * Run the toy counter machine on `createZag` under its own root, as a
 * component would, with one independent reader per API property.
 *
 * The readers are what a JSX binding is: each tracks one property. Their
 * history is the adapter's observable output, so tests assert on that instead
 * of on timing.
 *
 * @param adapt - The adapter under test.
 * @param props - The counter's props.
 * @returns The API, the readers' history, and the root's `dispose`.
 */
const createCounterProbe = (
  adapt: CreateZag,
  props: Accessor<CounterProps>,
): CounterProbe => {
  const seen: CounterProbe["seen"] = { disabled: [], max: [], value: [] };
  const runs: CounterProbe["runs"] = { disabled: 0, max: 0, value: 0 };

  const watch = <T>(key: Watched, read: () => T, history: T[]): void => {
    createEffect(
      () => {
        runs[key] += 1;
        return read();
      },
      (value) => {
        history.push(value);
      },
    );
  };

  return createRoot((dispose) => {
    const api = adapt(machine, connect, props);
    watch("disabled", () => api.disabled, seen.disabled);
    watch("max", () => api.max, seen.max);
    watch("value", () => api.value, seen.value);
    return { api, dispose, runs, seen };
  });
};

// Not failures of the code under test, so exempt in every scenario:
//
// - HOT_SCOPE_TIME compares wall-clock time against a budget, so whether it
//   fires depends on how loaded the machine running the tests is.
// - FALLBACK_FLASH reports a <Loading> fallback shown for under 150 ms. Every
//   test that shows a fallback resolves its data at once, so each raises it:
//   it describes the test's fake server, not the adapter.
const TIMING_DEPENDENT: readonly DiagnosticCode[] = [
  "HOT_SCOPE_TIME",
  "FALLBACK_FLASH",
];

/** A diagnostic a scenario can be declared to raise: any but the exempt ones. */
type KnownDiagnostic = Exclude<
  DiagnosticCode,
  "FALLBACK_FLASH" | "HOT_SCOPE_TIME"
>;

/**
 * Run a scenario and fail it on any Solid dev diagnostic.
 *
 * `known` lists diagnostics the scenario is expected to raise. Each must
 * actually fire, so the list cannot go stale.
 *
 * @param scenario - The scenario's name, for the report.
 * @param run - The scenario.
 * @param known - Diagnostics this scenario must raise.
 * @returns What was captured.
 */
const withoutDiagnostics = async (
  scenario: string,
  run: () => Promise<void>,
  known: readonly KnownDiagnostic[] = [],
): Promise<DiagnosticsArtifact> => {
  const { artifact } = await captureArtifact(run, { scenario });
  for (const code of known) {
    expectDiagnostic(artifact, code);
  }
  expectNoDiagnostics(artifact, { allow: [...TIMING_DEPENDENT, ...known] });
  return artifact;
};

export {
  createCounterProbe,
  deferred,
  pending,
  press,
  settle,
  settleFrames,
  withoutDiagnostics,
};
export type { CounterProbe, CreateZag, Deferred, KnownDiagnostic, Pending };

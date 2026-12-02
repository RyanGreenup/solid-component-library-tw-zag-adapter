/**
 * The Solid adapter for Zag's framework-free `VanillaMachine`.
 *
 * Zag owns the machine's state and Solid only reads it. The adapter is three
 * pipes: props in, lifecycle, and state out. `createZag`, at the bottom of
 * this file, is all three, and it owns every piece of the adapter's own
 * mutable state: `phase` and `run`. The helpers above it take values and own
 * nothing.
 *
 * Rules that hold for all of this file (see notes.md, "Principles"):
 * - nothing is written from inside a memo or an effect's compute;
 * - no `untrack` hides a read (`tests/structure.test.ts` bans the call);
 * - a controlled value is read live, never copied into a signal by an effect.
 */
import type { InputProps, Machine, MachineSchema, Service } from "@zag-js/core";
import type { Accessor, Store } from "solid-js";

import { VanillaMachine } from "@zag-js/vanilla";
import {
  createEffect,
  createMemo,
  createProjection,
  createSignal,
  createUniqueId,
  flush,
  getObserver,
  onCleanup,
} from "solid-js";

import type { Normalize } from "./normalize-props.js";

import { normalizeProps } from "./normalize-props.js";

/** A machine's props with `id` optional: the adapter generates one. */
type ZagProps<S extends MachineSchema> = Omit<InputProps<S>, "id"> & {
  id?: string | undefined;
};

/** A machine package's `connect`: it turns the running service into the API. */
type Connect<S extends MachineSchema, Api extends object> = (
  service: Service<S>,
  normalize: Normalize,
) => Api;

/**
 * Which call Solid is making into the machine right now. `idle` means none:
 * the machine is running on its own, from an event or a queued transition.
 *
 * Two decisions read it:
 * - A callback prop flushes after it returns only when `idle`. That is where
 *   the parent answers the machine, and the machine carries on in the same
 *   task. The flush makes the answer, such as a new controlled value, visible
 *   in the machine's props before it does. Without it the machine compares
 *   against the previous value and can undo the user's edit (a controlled
 *   text field drops typed characters). While Solid is the caller a flush is
 *   already running, and another would be a no-op inside it. Without this
 *   flush the contract clause "events sent in one task each see the parent
 *   answer" and the two typing-burst tests in `tests/number-input.test.tsx`
 *   fail. Those also show that the flush, mid-transition, leaves the parent's
 *   own action, optimistic value and `<Loading>` boundary undisturbed.
 * - A publish counts as news unless `syncing`. The publish that answers a
 *   props change is not: the API has already re-derived from those props.
 */
type Phase = "idle" | "starting" | "stopping" | "syncing";

/**
 * Where the machine is in its life. Committed props, the props as of the last
 * committed render, exist only once it runs.
 *
 * One decision reads it: which props an untracked read gets.
 * - `running`: the committed ones. The reader is the machine's own imperative
 *   code (an event handler, a queued transition), which must not see props
 *   that have not rendered.
 * - `built`: the live ones. The machine has not started and ignores events,
 *   so the only possible reader is the caller, using the API before the first
 *   commit (from a component's setup code, or on the server, where effects
 *   never run). Nothing older exists to give it.
 */
type Run<S extends MachineSchema> =
  | { committed: InputProps<S>; status: "running"; vm: VanillaMachine<S> }
  | { status: "built" };

type Handler = (...args: unknown[]) => unknown;

const isHandler = (key: string, value: unknown): value is Handler =>
  key.startsWith("on") && typeof value === "function";

/**
 * Copy `props` with every callback prop (`onValueChange`, `onOpenChange`, ...)
 * wrapped so that `after` runs once the callback has returned.
 *
 * @param props - The props to copy.
 * @param after - What to run after each callback.
 * @returns The copy.
 */
const wrapHandlers = (
  props: Record<string, unknown>,
  after: () => void,
): Record<string, unknown> => {
  const wrapped = { ...props };
  for (const [key, value] of Object.entries(props)) {
    if (isHandler(key, value)) {
      wrapped[key] = (...args: unknown[]): unknown => {
        const result = value(...args);
        after();
        return result;
      };
    }
  }
  return wrapped;
};

/**
 * Construct the `VanillaMachine` inside a memo and return the same instance on
 * every later run. Building inside a memo lets the first props read suspend
 * under `<Loading>` while a prop is still loading. Later runs return the same
 * machine and so stop tracking.
 *
 * @param machine - The machine definition from a `@zag-js/*` package.
 * @param readProps - What the machine reads its props through, on every access.
 * @returns An accessor of the one instance.
 */
const createMachineOnce = <S extends MachineSchema>(
  machine: Machine<S>,
  readProps: () => InputProps<S>,
): Accessor<VanillaMachine<S>> =>
  createMemo<VanillaMachine<S>>(
    (existing) => existing ?? new VanillaMachine(machine, readProps),
  );

/**
 * Turn the API objects `connect` builds into one store. `connect` returns a
 * new object on every machine update; a projection reconciles each one into
 * the store, so a reader re-runs only when the part it reads changed:
 * `api.open` when `open` flips, not on every update.
 *
 * The casts are only for the compiler: `createProjection` rejects array
 * types, which it cannot rule out for a generic `Api`. Every `connect`
 * returns a plain object, and the store holds exactly that.
 *
 * @param derive - Builds the current API object. Its reads are tracked.
 * @returns The API as a read-only store.
 */
const projectApi = <Api extends object>(derive: () => Api): Store<Api> => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
  const plain = derive as () => Record<string, unknown>;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
  return createProjection(plain) as unknown as Store<Api>;
};

/**
 * Run one Zag machine for the life of the calling component and return the
 * machine's connected API as a read-only store.
 *
 * Read the API like props, `api.open` or `api.getRootProps()`, and do not
 * destructure it: each property read is tracked on its own.
 *
 * `props` is an accessor so its reads are tracked. Like any derived value it
 * may read async sources, in which case reading the API suspends to the
 * nearest `<Loading>` boundary with them.
 *
 * @example
 * const api = createZag(accordion.machine, accordion.connect, () => ({
 *   value: props.value,
 *   onValueChange: (details) => props.onValueChange?.(details.value),
 * }));
 * return <div {...api.getRootProps()} />;
 *
 * @param machine - The machine definition from a `@zag-js/*` package.
 * @param connect - The same package's `connect`.
 * @param props - The machine's props, as an accessor so each read is tracked.
 * @returns The connected API. Reading a property subscribes to that property.
 */
const createZag = <S extends MachineSchema, Api extends object>(
  machine: Machine<S>,
  connect: Connect<S, Api>,
  props: Accessor<ZagProps<S>>,
): Store<Api> => {
  // An id from Solid, so the server and the client agree on it.
  const id = createUniqueId();

  // The adapter's whole mutable state. See `Phase` and `Run`.
  let phase: Phase = "idle";
  let run: Run<S> = { status: "built" };

  const callMachine = (
    during: Exclude<Phase, "idle">,
    fn: () => void,
  ): void => {
    phase = during;
    try {
      fn();
    } finally {
      phase = "idle";
    }
  };

  // Props in. A tracked read (the API store, a JSX binding) subscribes to the
  // live props; anywhere else there is nothing to subscribe.
  const flushIfIdle = (): void => {
    if (phase === "idle") {
      flush();
    }
  };
  const current = createMemo(
    (): InputProps<S> =>
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the props the caller typed, with `id` filled in and callbacks wrapped
      wrapHandlers({ id, ...props() }, flushIfIdle) as InputProps<S>,
  );
  const readProps = (): InputProps<S> =>
    getObserver() || run.status === "built" ? current() : run.committed;

  // Lifecycle. Start after the first commit. On a props change, an empty
  // update makes the machine publish and so re-check the props it watches.
  const instance = createMachineOnce(machine, readProps);
  const [version, setVersion] = createSignal(0);
  createEffect(
    () => ({ committed: current(), vm: instance() }),
    ({ committed, vm }) => {
      if (run.status === "running") {
        run = { ...run, committed };
        callMachine("syncing", () => {
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- an empty patch
          vm.updateProps({} as InputProps<S>);
        });
        return;
      }
      run = { committed, status: "running", vm };
      vm.subscribe(() => {
        if (phase !== "syncing") {
          setVersion((count) => count + 1);
        }
      });
      callMachine("starting", () => {
        vm.start();
      });
    },
  );
  onCleanup(() => {
    if (run.status === "running") {
      const { vm } = run;
      callMachine("stopping", () => {
        vm.stop();
      });
    }
  });

  // State out. `connect` reads the props through the machine, tracked here.
  return projectApi(() => {
    version();
    return connect(instance().service, normalizeProps);
  });
};

export { createZag };
export type { Connect, ZagProps };

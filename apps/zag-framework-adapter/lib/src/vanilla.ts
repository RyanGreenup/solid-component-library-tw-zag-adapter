/**
 * The Solid adapter for Zag's framework-free `VanillaMachine`.
 *
 * Zag owns the state and Solid only reads it. The adapter is three pipes:
 * props in, state out, and lifecycle. The body of `createZag`, at the bottom
 * of this file, calls them in order. Every step is still empty; its doc
 * comment says what it will decide.
 *
 * Rules that hold for all of this file (see notes.md, "Principles"):
 * - nothing is written from inside a memo or an effect's compute;
 * - no `untrack` hides a read (`tests/structure.test.ts` bans the call);
 * - a controlled value is read live, never copied into a signal by an effect.
 */

/* oxlint-disable sonarjs/no-use-of-empty-return-value -- the steps only throw until they are implemented; remove this line with the last stub */
import type { InputProps, Machine, MachineSchema, Service } from "@zag-js/core";
import type { NormalizeProps } from "@zag-js/types";
import type { VanillaMachine } from "@zag-js/vanilla";
import type { Accessor, Store } from "solid-js";

import { createUniqueId } from "solid-js";

import type { PropTypes } from "./normalize-props.js";

/** A machine's props with `id` optional: the adapter generates one. */
type ZagProps<S extends MachineSchema> = Omit<InputProps<S>, "id"> & {
  id?: string | undefined;
};

/** A machine package's `connect`: it turns the running service into the API. */
type Connect<S extends MachineSchema, Api extends object> = (
  service: Service<S>,
  normalize: NormalizeProps<PropTypes>,
) => Api;

/**
 * Serves the machine its props. It has two views, and whether something is
 * listening (`getObserver()`) decides which one a read gets:
 * - inside a tracking scope it returns the live props;
 * - anywhere else it returns the props as of the last committed render.
 */
type PropsReader<S extends MachineSchema> = () => InputProps<S>;

/** The one machine instance, behind the memo that built it. */
type MachineRef<S extends MachineSchema> = Accessor<VanillaMachine<S>>;

/**
 * Pipe 1, props in. Build the `PropsReader` over the caller's accessor, with
 * `id` filled in.
 *
 * It will also wrap each callback prop (`onValueChange`, `onOpenChange`, ...)
 * so that `flush()` runs after the callback returns. The parent's answer is
 * then visible before the machine carries on in the same task. The flush is
 * skipped while a start, update or stop call is running, because Solid is
 * already flushing then.
 *
 * @param props - The caller's props accessor.
 * @param id - The generated id, used when the caller passes none.
 * @returns The reader the machine gets its props from.
 */
const createPropsReader = <S extends MachineSchema>(
  props: Accessor<ZagProps<S>>,
  id: string,
): PropsReader<S> => {
  throw new Error(`not implemented: createPropsReader(${typeof props}, ${id})`);
};

/**
 * Pipe 3a, lifecycle. Construct the `VanillaMachine` inside a memo and return
 * the same instance on every later run. Building inside a memo lets the first
 * props read suspend under `<Loading>` while a prop is still loading.
 *
 * @param machine - The machine definition from a `@zag-js/*` package.
 * @param readProps - The reader from pipe 1.
 * @returns An accessor of the one instance.
 */
const createMachineOnce = <S extends MachineSchema>(
  machine: Machine<S>,
  readProps: PropsReader<S>,
): MachineRef<S> => {
  throw new Error(
    `not implemented: createMachineOnce(${typeof machine}, ${typeof readProps})`,
  );
};

/**
 * Pipe 2a, state out. Subscribe to the machine and return a counter that goes
 * up on each publish. A publish caused by the adapter's own `updateProps` call
 * will not count: the store has already re-derived from those props.
 *
 * @param instance - The machine from pipe 3a.
 * @returns The version signal's accessor.
 */
const subscribeVersion = <S extends MachineSchema>(
  instance: MachineRef<S>,
): Accessor<number> => {
  throw new Error(`not implemented: subscribeVersion(${typeof instance})`);
};

/**
 * Pipe 3b, lifecycle. Drive the machine from Solid's lifecycle. It will:
 * - start the machine after the first render commits, in the apply half of an
 *   effect;
 * - on a prop change, call `updateProps({})`. Merging nothing keeps
 *   `readProps` the only source of props; the call makes the machine re-check
 *   the props it watches and restart its effects;
 * - stop the machine on disposal, which also drops the subscription.
 *
 * @param instance - The machine from pipe 3a.
 * @param props - The caller's props accessor, read to know when props change.
 */
const runLifecycle = <S extends MachineSchema>(
  instance: MachineRef<S>,
  props: Accessor<ZagProps<S>>,
): void => {
  throw new Error(
    `not implemented: runLifecycle(${typeof instance}, ${typeof props})`,
  );
};

/** What pipe 2b needs to derive the API. */
interface ProjectApiInput<S extends MachineSchema, Api extends object> {
  connect: Connect<S, Api>;
  instance: MachineRef<S>;
  version: Accessor<number>;
}

/**
 * Pipe 2b, state out. Call `connect` on each version and reconcile the new API
 * object into a store with `createProjection`. A reader of `api.open` then
 * re-runs only when `open` changes, not on every machine update.
 *
 * @param input - The machine, its `connect`, and the version signal.
 * @returns The connected API as a read-only store.
 */
const projectApi = <S extends MachineSchema, Api extends object>(
  input: ProjectApiInput<S, Api>,
): Store<Api> => {
  throw new Error(`not implemented: projectApi(${Object.keys(input).length})`);
};

/**
 * Run one Zag machine for the life of the calling component and return the
 * machine's connected API as a read-only store.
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

  // 1. Props in.
  const readProps = createPropsReader(props, id);

  // 3a. Lifecycle: build the machine once.
  const instance = createMachineOnce(machine, readProps);

  // 2a. State out: one version signal, bumped on every publish.
  const version = subscribeVersion(instance);

  // 3b. Lifecycle: start after the first commit, re-check on prop change, stop.
  runLifecycle(instance, props);

  // 2b. State out: the API as a projection.
  return projectApi({ connect, instance, version });
};

export { createZag };
export type { Connect, ZagProps };

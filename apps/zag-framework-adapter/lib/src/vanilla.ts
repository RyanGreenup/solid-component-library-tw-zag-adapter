/**
 * The Solid adapter for Zag's framework-free `VanillaMachine`.
 *
 * Zag owns the state and Solid only reads it. The adapter is three pipes:
 * props in, state out, and lifecycle. The body of `createZag`, at the bottom
 * of this file, calls them in order.
 *
 * Rules that hold for all of this file (see notes.md, "Principles"):
 * - nothing is written from inside a memo or an effect's compute;
 * - no `untrack` hides a read (`tests/structure.test.ts` bans the call);
 * - a controlled value is read live, never copied into a signal by an effect.
 */
import type { InputProps, Machine, MachineSchema, Service } from "@zag-js/core";
import type { NormalizeProps } from "@zag-js/types";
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

import type { PropTypes } from "./normalize-props.js";

import { normalizeProps } from "./normalize-props.js";

/** A machine's props with `id` optional: the adapter generates one. */
type ZagProps<S extends MachineSchema> = Omit<InputProps<S>, "id"> & {
  id?: string | undefined;
};

/** A machine package's `connect`: it turns the running service into the API. */
type Connect<S extends MachineSchema, Api extends object> = (
  service: Service<S>,
  normalize: NormalizeProps<PropTypes>,
) => Api;

/** The one machine instance, behind the memo that built it. */
type MachineRef<S extends MachineSchema> = Accessor<VanillaMachine<S>>;

type Handler = (...args: unknown[]) => unknown;

/** Pipe 1: how the machine, and the rest of the adapter, get at the props. */
interface PropsPipe<S extends MachineSchema> {
  /**
   * Record the props of the render that just committed. The machine's
   * imperative code reads these.
   */
  commit: (props: InputProps<S>) => void;
  /** The live props, with `id` filled in and callbacks wrapped. Tracked. */
  current: Accessor<InputProps<S>>;
  /**
   * Call into the machine from one of Solid's own phases (an effect, a
   * cleanup). Callback props do not flush while `fn` runs.
   */
  fromSolid: (fn: () => void) => void;
  /**
   * The reader the machine is built on. It has two views, and whether
   * something is listening (`getObserver()`) decides which one a read gets:
   * inside a tracking scope the live props, anywhere else the committed ones.
   */
  read: () => InputProps<S>;
}

const isHandler = (key: string, value: unknown): value is Handler =>
  key.startsWith("on") && typeof value === "function";

/**
 * Pipe 1, props in. Build the reader the machine gets its props from.
 *
 * A callback prop (`onValueChange`, `onOpenChange`, ...) is where the parent
 * answers the machine, and the machine carries on in the same task right
 * after it returns. Each one is wrapped so that `flush()` runs after it: the
 * parent's answer, such as a new controlled value, is then visible in the
 * machine's props before it carries on. Without the flush the machine
 * compares against the previous value and can undo the user's edit (a
 * controlled text field drops typed characters).
 *
 * @param props - The caller's props accessor.
 * @param id - The generated id, used when the caller passes none.
 * @returns The pipe: the live props, the committed props, and the reader.
 */
const createPropsPipe = <S extends MachineSchema>(
  props: Accessor<ZagProps<S>>,
  id: string,
): PropsPipe<S> => {
  // True while Solid itself is calling into the machine. A flush there would
  // be a no-op inside the flush that is already running.
  let inSolidPhase = false;

  const flushAfter =
    (handler: Handler): Handler =>
    (...args) => {
      const result = handler(...args);
      if (!inSolidPhase) {
        flush();
      }
      return result;
    };

  const current = createMemo((): InputProps<S> => {
    const next: Record<string, unknown> = { id, ...props() };
    for (const [key, value] of Object.entries(next)) {
      if (isHandler(key, value)) {
        next[key] = flushAfter(value);
      }
    }
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the same props the caller typed, with `id` filled in and callbacks wrapped
    return next as InputProps<S>;
  });

  // Assigned by `commit` before the machine starts, and no machine code runs
  // imperatively before then.
  const snapshot: { committed?: InputProps<S> } = {};

  return {
    commit: (next) => {
      snapshot.committed = next;
    },
    current,
    fromSolid: (fn) => {
      inSolidPhase = true;
      try {
        fn();
      } finally {
        inSolidPhase = false;
      }
    },
    // Under a tracking scope the read subscribes, which is what makes the API
    // reactive to props. Anywhere else there is nothing to subscribe.
    read: () => (getObserver() ? current() : (snapshot.committed ?? current())),
  };
};

/**
 * Pipe 3a, lifecycle. Construct the `VanillaMachine` inside a memo and return
 * the same instance on every later run. Building inside a memo lets the first
 * props read suspend under `<Loading>` while a prop is still loading. Later
 * runs return the same machine and so stop tracking.
 *
 * @param machine - The machine definition from a `@zag-js/*` package.
 * @param readProps - The reader from pipe 1.
 * @returns An accessor of the one instance.
 */
const createMachineOnce = <S extends MachineSchema>(
  machine: Machine<S>,
  readProps: () => InputProps<S>,
): MachineRef<S> =>
  createMemo<VanillaMachine<S>>(
    (existing) => existing ?? new VanillaMachine(machine, readProps),
  );

/**
 * Pipes 3b and 2a, lifecycle and state out. Drive the machine from Solid's
 * lifecycle, and count its publishes. It:
 * - starts the machine after the first render commits, in the apply half of an
 *   effect, and subscribes to it there;
 * - on a prop change, calls `updateProps({})`. Merging nothing keeps the
 *   reader the only source of props; the call makes the machine re-check the
 *   props it watches and restart its effects. That publish does not count:
 *   the API has already re-derived from those props;
 * - stops the machine on disposal, which also drops the subscription.
 *
 * The subscription lives here and not in a step of its own because the
 * machine can only be reached once the memo that builds it has settled.
 *
 * @param instance - The machine from pipe 3a.
 * @param pipe - The props pipe from pipe 1.
 * @returns The version: a counter that goes up on each publish.
 */
const runLifecycle = <S extends MachineSchema>(
  instance: MachineRef<S>,
  pipe: PropsPipe<S>,
): Accessor<number> => {
  const [version, setVersion] = createSignal(0);
  const running: { vm?: VanillaMachine<S> } = {};
  let syncingProps = false;

  const start = (vm: VanillaMachine<S>): void => {
    running.vm = vm;
    vm.subscribe(() => {
      if (!syncingProps) {
        setVersion((count) => count + 1);
      }
    });
    pipe.fromSolid(() => {
      vm.start();
    });
  };

  const sync = (vm: VanillaMachine<S>): void => {
    syncingProps = true;
    try {
      pipe.fromSolid(() => {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- an empty patch: it merges nothing and only makes the machine publish
        vm.updateProps({} as InputProps<S>);
      });
    } finally {
      syncingProps = false;
    }
  };

  createEffect(
    () => ({ props: pipe.current(), vm: instance() }),
    ({ props, vm }) => {
      pipe.commit(props);
      if (running.vm) {
        sync(vm);
      } else {
        start(vm);
      }
    },
  );

  onCleanup(() => {
    pipe.fromSolid(() => {
      running.vm?.stop();
    });
  });

  return version;
};

/** What pipe 2b needs to derive the API. */
interface ProjectApiInput<S extends MachineSchema, Api extends object> {
  connect: Connect<S, Api>;
  instance: MachineRef<S>;
  props: Accessor<InputProps<S>>;
  version: Accessor<number>;
}

/**
 * Pipe 2b, state out. Call `connect` on each version and on each props change,
 * and reconcile the new API object into a store with `createProjection`. A
 * reader of `api.open` then re-runs only when `open` changes, not on every
 * machine update.
 *
 * @param input - The machine, its `connect`, the live props and the version.
 * @returns The connected API as a read-only store.
 */
const projectApi = <S extends MachineSchema, Api extends object>(
  input: ProjectApiInput<S, Api>,
): Store<Api> => {
  const derive = (): Record<string, unknown> => {
    input.props();
    input.version();
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `createProjection` rejects array types, which it cannot rule out for a generic `Api`; every `connect` returns a plain object
    return input.connect(input.instance().service, normalizeProps) as Record<
      string,
      unknown
    >;
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the projection holds exactly what `connect` returned, see `derive`
  return createProjection(derive) as unknown as Store<Api>;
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

  // 1. Props in.
  const pipe = createPropsPipe(props, id);

  // 3a. Lifecycle: build the machine once.
  const instance = createMachineOnce(machine, pipe.read);

  // 3b and 2a. Lifecycle and state out: start, re-check on prop change, stop;
  // one version signal, bumped on every publish.
  const version = runLifecycle(instance, pipe);

  // 2b. State out: the API as a projection.
  return projectApi({ connect, instance, props: pipe.current, version });
};

export { createZag };
export type { Connect, ZagProps };

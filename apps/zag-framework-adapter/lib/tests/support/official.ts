import type { InputProps, Machine, MachineSchema, Service } from "@zag-js/core";
import type { Accessor, Store } from "solid-js";

import { useMachine } from "@zag-js/solid";
import {
  createMemo,
  createProjection,
  createUniqueId,
  getOwner,
  runWithOwner,
} from "solid-js";

import type { Connect, ZagProps } from "../../src/index.js";

import { normalizeProps } from "../../src/index.js";

/**
 * `createZag` on Zag's official Solid adapter, `@zag-js/solid`.
 *
 * Not part of the library: kept so adapter-contract.test.tsx can hold it to
 * the same clauses as the vanilla adapter. Its gaps in 2.0.0-next.4 are listed
 * there, each with its reason. Delete the vanilla adapter if this one comes
 * to pass every clause.
 *
 * @param machine - The machine definition from a `@zag-js/*` package.
 * @param connect - The same package's `connect`.
 * @param props - The machine's props, as an accessor.
 * @returns The connected API as a read-only store.
 */
const createZag = <S extends MachineSchema, Api extends object>(
  machine: Machine<S>,
  connect: Connect<S, Api>,
  props: Accessor<ZagProps<S>>,
): Store<Api> => {
  const id = createUniqueId();
  const owner = getOwner();
  const resolved = createMemo(
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the caller's props with `id` filled in
    () => ({ id, ...props() }) as InputProps<S>,
  );
  // `useMachine` reads its props untracked while it sets up, so a prop that
  // is still loading would never be picked up. Read the props here first, in
  // a tracked scope: the memo suspends until they land, then builds once.
  const service = createMemo<Service<S>>((existing) => {
    if (existing) {
      return existing;
    }
    resolved();
    return runWithOwner(owner, () => useMachine(machine, resolved));
  });
  // Same output as the vanilla adapter: a store, so each read is tracked on
  // its own. The casts are for `createProjection`'s array check, see
  // src/vanilla.ts.
  const derive = (): Record<string, unknown> =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every `connect` returns a plain object
    connect(service(), normalizeProps) as Record<string, unknown>;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the projection holds exactly what `connect` returned
  return createProjection(derive) as unknown as Store<Api>;
};

export { createZag };

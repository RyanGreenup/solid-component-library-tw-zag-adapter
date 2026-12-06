# zag-framework-adapter-lib

A Solid 2 adapter for Zag's framework-free `VanillaMachine`. It runs one Zag
machine for the life of a component and returns the machine's connected API as a
read-only store. The design is in `notes.md` at the repository root.

This is a scaffold. The types, the boundaries and the flow are in place and
checked; every decision and every effect still throws `not implemented`.

## Layout

```text
src/
  index.ts            START HERE. The one seam: what a component may import.
  vanilla.ts          createZag. Its body lists the flow; each step is empty.
  normalize-props.ts  Zag's React-style prop names to Solid's. Pure.
tests/
  structure.test.ts          Guards that run today (see below).
  adapter-contract.test.tsx  The ten-clause contract. Two clauses, skipped.
  toggle.fixture.tsx         The reference caller: a Toggle on createZag.
```

## Reading order

1. `src/index.ts`, for the public surface.
2. `createZag` at the bottom of `src/vanilla.ts`, for the flow.
3. `tests/adapter-contract.test.tsx`, for what the adapter must guarantee.

## One call, by type

```text
Accessor<ZagProps<S>>         the caller's props
  to PropsReader<S>           pipe 1: live inside a tracking scope, committed outside
  to MachineRef<S>            pipe 3a: the one VanillaMachine, built in a memo
  to Accessor<number>         pipe 2a: a version, bumped on each publish
  to Store<Api>               pipe 2b: connect(), reconciled by createProjection
```

## What enforces the shape

`tests/structure.test.ts` holds the rules no type can express. Each one was
broken on purpose and seen to fail:

- only `vanilla.ts` imports `@zag-js/vanilla` or `@zag-js/solid`;
- no file under `src` calls `untrack`;
- every `@zag-js/*` entry in the workspace catalog is one exact version;
- `VanillaMachine` still has `start`, `stop`, `updateProps`, `subscribe` and
  `service`. This one is a type assertion, so `check-types` reports it, not
  `test`.

The structure test reads `src` only. It does not stop a consumer package from
importing a Zag runtime directly; add that rule where the components live.

## Order of work

1. `toSolidProps`: pure, needs no machine and no DOM.
2. `createPropsReader`, then `createMachineOnce`, `subscribeVersion`,
   `runLifecycle` and `projectApi`, in the order `createZag` calls them.
3. Remove `.skip` from the two written clauses, then write the other eight.
4. Add `@zag-js/solid` to the contract's adapter list and assert its gaps.

`test:coverage` has 80% thresholds and fails until the steps have bodies.

# zag-framework-adapter-lib

A Solid 2 adapter for Zag's framework-free `VanillaMachine`. It runs one Zag
machine for the life of a component and returns the machine's connected API as a
read-only store. The design is in `notes.md` at the repository root.

```tsx
const api = createZag(toggle.machine, toggle.connect, () => ({
  pressed: props.pressed,
  onPressedChange: props.onPressedChange,
}));
return <button {...api.getRootProps()}>{props.children}</button>;
```

## Layout

```text
src/
  index.ts            START HERE. The one seam: what a component may import.
  vanilla.ts          createZag. Its body lists the flow, one step per pipe.
  normalize-props.ts  Zag's React-style prop names to Solid's. Pure.
tests/
  adapter-contract.test.tsx  The ten-clause contract, run against two adapters.
  normalize-props.test.ts    Unit tests for the prop translation.
  toggle.test.tsx            A real machine on a real element.
  toggle.fixture.tsx         The reference caller: a Toggle on createZag.
  structure.test.ts          Guards for the rules no type can express.
  support/
    toy-machine.ts    A counter with every kind of prop an adapter must carry.
    harness.ts        Probe, settle, and the Solid diagnostics guard.
    official.ts       createZag on @zag-js/solid, for comparison only.
```

## Reading order

1. `src/index.ts`, for the public surface.
2. `createZag` at the bottom of `src/vanilla.ts`, for the flow.
3. `tests/adapter-contract.test.tsx`, for what the adapter must guarantee.

## One call, by type

```text
Accessor<ZagProps<S>>    the caller's props
  to PropsPipe<S>        pipe 1: live inside a tracking scope, committed outside
  to MachineRef<S>       pipe 3a: the one VanillaMachine, built in a memo
  to Accessor<number>    pipes 3b and 2a: start, sync, stop; a version per publish
  to Store<Api>          pipe 2b: connect(), reconciled by createProjection
```

## The contract

`tests/adapter-contract.test.tsx` states ten clauses and runs each one against
both adapters, under Solid's dev diagnostics guard. The vanilla adapter passes
all ten. The official `@zag-js/solid` adapter, at `2.0.0-next.4`, has two gaps,
which are asserted, not skipped:

- events sent in one task do not each see the parent's answer (the test is
  marked as expected to fail);
- a watched prop change raises `EFFECT_RELAY_TEAR` (the test requires it).

If an upstream release closes a gap, its test turns red. When the official
adapter passes every clause, delete `vanilla.ts` and export the official one.

## What enforces the shape

`tests/structure.test.ts` holds the rules no type can express:

- only `vanilla.ts` imports `@zag-js/vanilla` or `@zag-js/solid`;
- no file under `src` calls `untrack`;
- every `@zag-js/*` entry in the workspace catalog is one exact version;
- `VanillaMachine` still has `start`, `stop`, `updateProps`, `subscribe` and
  `service`. This one is a type assertion, so `check-types` reports it, not
  `test`.

The structure test reads `src` only. It does not stop a consumer package from
importing a Zag runtime directly; add that rule where the components live.

## Limits

- `connect` returns new prop-getter functions on every update, so each
  `{...api.getXProps()}` spread re-runs on every machine update. That is fine
  for a component's few fixed elements, not for long lists.
- Server rendering is untested.
- The tests run in jsdom. No browser test runs a machine on this adapter yet.

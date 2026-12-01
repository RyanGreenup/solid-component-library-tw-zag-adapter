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

## Putting props on an element

A part has three sets of props for one element: its own defaults, what the
caller passed, and what the machine wants. A spread cannot combine them: a later
spread replaces an earlier one whole, so the machine's `onClick` would drop the
caller's. `mergeProps` takes the sources in rising order of authority:

```tsx
<button
  {...mergeProps<ComponentProps<"button">>(
    { "data-slot": "dialog-trigger" },
    rest,
    api.getTriggerProps(),
  )}
>
  {props.children}
</button>
```

- An `on...` handler or a `ref` that several sources set runs for each, in
  order.
- `style` is merged declaration by declaration; the later source wins.
- Any other prop takes its last defined value, so the machine keeps its `id` and
  its ARIA state.
- `children` is never copied. Render them as the element's content: carried in a
  spread next to a machine's props, they would be built again every time the
  machine publishes.

`RenderProp` is the type of a part's `render` prop, which hands the merged props
to another element in place of the part's own.

## Layout

```text
src/
  index.ts            START HERE. The whole public surface: createZag, createPresence,
                      mergeProps.
  vanilla.ts          createZag. It owns all of the adapter's mutable state.
  normalize-props.ts  Zag's React-style prop names to Solid's. Pure.
  presence.ts         createPresence: keeps content mounted while it animates out.
  merge-props.ts      mergeProps: a part's, the caller's and the machine's props
                      on one element. Pure.
tests/
  adapter-contract.test.tsx  The eleven-clause contract, run against two adapters.
  normalize-props.test.ts    Unit tests for the prop translation.
  merge-props.test.ts        Unit tests for the merge rule.
  presence.test.tsx          Mounting, hiding and unmounting around an exit.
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

## How createZag is built

`createZag` is three pipes in one function: props in, lifecycle, state out. It
owns the adapter's only mutable state, two values:

```ts
/** Which call Solid is making into the machine right now. */
type Phase = "idle" | "starting" | "stopping" | "syncing";

/** Where the machine is in its life. */
type Run<S> =
  | { status: "built" }
  | { status: "running"; committed: InputProps<S>; vm: VanillaMachine<S> };
```

Three decisions read them:

- a callback prop flushes after it returns only when the phase is `idle`;
- a machine publish counts as news unless the phase is `syncing`;
- an untracked props read gets `run.committed` once `running`. While `built` it
  gets the live props: the machine has not started, so the only reader is the
  caller using the API before the first commit.

The helpers `createZag` calls (wrapping callbacks, building the machine once,
projecting the API) take values and own nothing.

## The contract

`tests/adapter-contract.test.tsx` states eleven clauses and runs each one
against both adapters, under Solid's dev diagnostics guard. The vanilla adapter
passes all eleven. The official `@zag-js/solid` adapter, at `2.0.0-next.4`, has
two gaps, which are asserted, not skipped:

- events sent in one task do not each see the parent's answer (the test is
  marked as expected to fail);
- a watched prop change raises `EFFECT_RELAY_TEAR` (the test requires it).

If an upstream release closes a gap, its test turns red. The official adapter is
not a runtime a component can choose: it lives in `tests/support` only. If it
ever passes every clause, this package has no reason left to exist.

## What enforces the shape

`tests/structure.test.ts` holds the rules no type can express:

- every `@zag-js` package is imported by exactly one file in `src`: `core` and
  `vanilla` by `vanilla.ts`, `types` by `normalize-props.ts`, `presence` by
  `presence.ts`. A new package fails the test until it is given a home, so an
  upstream move or rename touches one file;
- the package's runtime exports are exactly `createZag`, `createPresence` and
  `mergeProps`;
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

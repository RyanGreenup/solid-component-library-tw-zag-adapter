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
caller's. `mergePartProps` takes the sources in rising order of authority:

```tsx
<button
  {...mergePartProps<ComponentProps<"button">>(
    { "data-slot": "dialog-trigger" },
    rest,
    api.getTriggerProps(),
  )}
>
  {props.children}
</button>
```

- An `on...` handler or a `ref` that several sources set runs for each, in
  order, even if an earlier one throws. A handler may be a function or Solid's
  bound `[handler, data]` pair. The same inputs give back the same composed
  function, so a spread does not rebind a handler or re-run a ref on every
  machine publish.
- `style` is merged declaration by declaration; the later source wins. A `null`
  style counts as none.
- Any other prop takes its last defined value, so the machine keeps its `id` and
  its ARIA state.
- `children` is never copied. Render them as the element's content: carried in a
  spread next to a machine's props, they would be built again every time the
  machine publishes.

`RenderProp` is the type of a part's `render` prop, which hands the merged props
to another element in place of the part's own. `RenderOrChildren` makes a part
take `render` or `children`, never both: the merged props carry no children, so
children given beside `render` would be dropped without a word.

### A part drawn as a button

Most parts that take `render` are buttons: a trigger, a close button.
`ButtonPart` is the whole pattern for one. It merges the part's `defaults`, the
caller's props and `machineProps`, in that order, and draws a
`<button type="button">` or, given `render`, the element `render` draws. The
`type` is a default for its own button only; the machine or the caller may set
another.

```tsx
const DialogClose = (props: ButtonPartProps<"dir" | "type">): JSX.Element => {
  const dialog = useDialogContext();
  return (
    <ButtonPart
      {...props}
      defaults={{ "data-slot": "dialog-close" }}
      machineProps={() => dialog.api.getCloseTriggerProps()}
    />
  );
};
```

`ButtonPartProps<Owned>` is the caller's side: a button's props and `render` or
children. `Owned` names the props the machine sets that a caller's value cannot
join; the type refuses them instead of letting the merge drop them without a
word. `ButtonPartElementProps` is what `render` receives.

`ButtonPart` is written without JSX, as the calls Solid's compiler emits, since
tsdown builds this package with no Solid JSX transform. It is the one runtime
import of `@solidjs/web` here.

## Layout

```text
src/
  index.ts            START HERE. The whole public surface: createZag, createPresence,
                      mergePartProps, ButtonPart.
  vanilla.ts          createZag. It owns all of the adapter's mutable state.
  normalize-props.ts  Zag's React-style prop names to Solid's. Pure.
  presence.ts         createPresence: keeps content mounted while it animates out.
  merge-props.ts      mergePartProps: a part's, the caller's and the machine's props
                      on one element. Pure.
  button-part.ts      ButtonPart: a part drawn as a button, or as what its render
                      draws, on mergePartProps.
tests/
  adapter-contract.test.tsx  The eleven-clause contract, run against two adapters.
  normalize-props.test.ts    Unit tests for the prop translation.
  merge-props.test.ts        Unit tests for the merge rule.
  button-part.test.tsx       ButtonPart: authority order, type, render, updates.
  presence.test.tsx          Mounting, hiding and unmounting around an exit.
  toggle.test.tsx            A real machine on a real element.
  number-input.test.tsx      A controlled field under a parent's action,
                             optimistic value and <Loading>: the evidence for the
                             flush after callbacks.
  accordion.test.tsx         A list value: bursts, remounts, parent control.
  server-accordion.test.tsx  Async controlled state: load, optimistic save,
                             revert, refetch without a rebuild.
  slider.test.tsx            Bounds, a prop change mid-life, a key burst.
  machines.browser.test.tsx  Chromium: real typing and caret, Tab order, pointer
                             drags, a prop change mid-drag.
  server.server.test.tsx     Server rendering: markup from props, no machine run.
  structure.test.ts          Guards for the rules no type can express.
  fixtures/                  Minimal components on createZag, one per machine.
                             toggle.tsx is the reference caller.
  support/
    toy-machine.ts    A counter with every kind of prop an adapter must carry.
    harness.ts        Probe, settle, press, deferred, and the Solid diagnostics
                      guard. No Node imports, so browser tests use it too.
    pointer.ts        Real mouse input through the DevTools protocol.
    official.ts       createZag on @zag-js/solid, for comparison only.
```

`pnpm test` runs three Vitest projects: `jsdom` (`*.test.tsx`), `browser`
(`*.browser.test.tsx`, Chromium through Playwright; run
`pnpm exec playwright install chromium` once) and `server` (`*.server.test.tsx`,
Node with Solid's server build).

Workspace packages that depend on this one read its source, not `dist`: the
`development` export condition (written by tsdown's `devExports`) points at
`src/index.ts`, and their Vitest and TypeScript configs ask for it. A published
copy gets the `dist` exports from `publishConfig`.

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

## The tests from the 12-05 example

The machine tests come from the 12-05 example app, with its components cut down
to fixtures here; its Playwright specs became `machines.browser.test.tsx` and
the dialog package's browser tests. Not brought over:

- `Switch` and `Counter`: no Zag machine.
- `Popover`: no machine either. It needs the app's `create-controllable` and the
  Zag DOM helpers, which have no home in this package yet. Its one adapter case,
  Escape order inside a dialog, is the dialog package's nested-dialog test.
- `Select`: it needs the app's `key-set`. Its adapter cases (an event burst,
  re-runs bounded by what changed) are contract clauses and the accordion and
  slider bursts.
- The Playwright console guard: `withoutDiagnostics` runs in-process in every
  project instead.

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
- the package's runtime exports are exactly `createZag`, `createPresence`,
  `mergePartProps` and `ButtonPart`;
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
- Server rendering is tested for markup only. Hydration is not tested.

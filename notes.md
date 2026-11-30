The adapter is `createZag` (`src/lib/zag/vanilla.ts`, about 170 lines;
`create-zag.ts` just re-exports it). It runs one Zag machine for the life of the
component that calls it and returns the machine's connected API as a read-only
Solid store.

```ts
const api = createZag(select.machine, connect, () => ({
  value: toArray(props.value),
  onValueChange: (details) => props.onValueChange?.(details.value),
}));
return <button {...api.getTriggerProps()} />;
```

## Core design: Zag owns the state, Solid only reads it

The machine is Zag's framework-free `VanillaMachine`, which knows nothing about
Solid. The adapter is the whole Solid side, and it is three pipes.

### 1. Props in

- **Props are an accessor.** You pass `() => ({ ... })`, so each prop read is
  tracked.
- **The machine reads props through one function, `readProps`, which serves two
  views:**
  - **Inside a tracking scope** (a JSX binding, the API derivation), it returns
    the live props. So a controlled value renders in the same flush as the prop
    that carries it, with no effect copying it into local state.
  - **Anywhere else** (event handlers, queued transitions), it returns the props
    as of the last committed render.

  The switch is `getObserver()`: whether something is listening decides which
  view a read gets.

- **Callback props flush.** After `onValueChange` or `onOpenChange` returns, the
  adapter calls `flush()`, so the parent's answer is visible before the machine
  carries on in the same task. Without it the machine compares against the old
  value, and a controlled text field can drop typed characters.

### 2. State out

- **One version signal.** The machine's `subscribe` bumps it on every publish.
- **The API is a projection.** `connect` builds a new API object on every
  update, and `createProjection` reconciles it into a store. So `api.open`
  re-runs its readers only when `open` changes, not on every update.
- **No echo.** When the adapter tells the machine about new props, that publish
  does not bump the version: the store has already re-derived from those props
  (the `syncingProps` flag).

### 3. Lifecycle

- **The machine is built once,** inside a memo, so the first props read can
  suspend under `<Loading>` while a prop is still loading. Later runs return the
  same instance.
- **It starts after the first render commits,** in the apply half of an effect.
- **Prop changes reach it as an empty `updateProps({})`.** Merging nothing keeps
  `readProps` the only source of props; the call exists so the machine re-checks
  the props it watches and restarts effects.
- **It stops on disposal,** which also drops the subscription.
- **No flushing during Solid's own phases.** The `inSolidPhase` guard skips the
  callback flush while the start, update or stop call is running, since a flush
  there would be a no-op inside the flush already in progress.

## Supporting pieces

- **`normalizeProps`:** translates Zag's React-style prop names for Solid:
  - `onFocus`/`onBlur` become `onFocusIn`/`onFocusOut` (the bubbling pair Solid
    delegates);
  - `onChange` becomes `onInput`, and `htmlFor` becomes `for`;
  - `style` objects are hyphenated;
  - boolean `aria-*` values become strings.
- **`ZagProps`:** a machine's props with `id` optional. The adapter generates an
  id with `createUniqueId`, so the server and client can agree on it.

## Principles

1. **Derive, don't copy.** Controlled values are read live, not mirrored into
   signals by effects. That is what removes the one-frame lag the official
   adapter has (`EFFECT_RELAY_TEAR`).
2. **One seam.** Components import `createZag`, never a Zag adapter, so the
   runtime is a one-file decision.
3. **Solid's rules hold:**
   - nothing is written from inside a memo or an effect's compute;
   - no `untrack` hides a read;
   - every scenario runs under the diagnostics guard (`withoutDiagnostics` in
     vitest, the console guard in Playwright).
4. **Fine-grained by default.** Readers subscribe to the property they read, not
   to the whole API.
5. **The contract is the spec.** `adapter-contract.test.tsx` states ten clauses
   and runs them against both adapters with a toy machine:
   - builds the machine once: its state survives a prop change;
   - tells the running machine when a prop it watches changes;
   - uncontrolled: starts from the default, owns its value, reports changes;
   - controlled: a change the parent ignores does not stick;
   - controlled: a value the parent sets shows in the same flush;
   - controlled: events sent in one task each see the parent answer;
   - a prop that is still loading suspends the API, then lands;
   - stops the machine on disposal;
   - re-runs only the readers of what changed;
   - gives each instance its own id and its own state.

   The official adapter's two gaps are asserted, not skipped, so a fix upstream
   turns its test red and the entry cannot go stale.

## What it does not do

- **It doesn't reduce per-element cost.** `connect` returns new prop-getter
  functions on every update, so each `{...api.getXProps()}` spread re-runs on
  every machine update. That is fine for a component's few fixed elements; for
  long lists it is why Select writes its item attributes by hand.
- **SSR is untested.** It was out of scope.
- **It is tied to Zag `2.0.0-next.4`.** Delete it if `@zag-js/solid` comes to
  pass all ten clauses.

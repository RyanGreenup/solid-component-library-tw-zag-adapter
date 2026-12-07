/**
 * START HERE. This file is the package's whole public surface, and the one
 * seam between Solid components and Zag.
 *
 * A component imports `createZag` from this package and its machines from
 * their own `@zag-js/*` packages. It never imports a Zag runtime
 * (`@zag-js/vanilla`, `@zag-js/solid`), so how machines are run is decided
 * here and nowhere else.
 *
 * Reading order:
 * 1. this file, for what a component may use;
 * 2. `createZag` at the bottom of `vanilla.ts`, for the flow;
 * 3. `tests/adapter-contract.test.tsx`, the clauses the adapter must pass.
 *
 * `createPresence` is the one helper built on `createZag` that every overlay
 * needs: it keeps content mounted while it animates out.
 *
 * `mergePartProps` is how a part puts its own props, the caller's and the
 * machine's on one element. A spread alone lets the last one replace the rest.
 * `ButtonPart` is that rule for a part drawn as a button, with its `render`.
 */
export { ButtonPart } from "./button-part.js";
export type {
  ButtonPartElementProps,
  ButtonPartOptions,
  ButtonPartProps,
} from "./button-part.js";
export { mergePartProps } from "./merge-props.js";
export type { RenderOrChildren, RenderProp } from "./merge-props.js";
export { createPresence } from "./presence.js";
export type { Presence, PresenceOptions, PresenceProps } from "./presence.js";
export { createZag } from "./vanilla.js";
export type { Connect, ZagProps } from "./vanilla.js";

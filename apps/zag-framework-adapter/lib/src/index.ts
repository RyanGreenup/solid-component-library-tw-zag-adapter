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
 * 3. `tests/adapter-contract.test.tsx`, the ten clauses the adapter must pass.
 */
export { createZag } from "./vanilla.js";
export type { Connect, ZagProps } from "./vanilla.js";

/**
 * START HERE. This file is the one seam between Solid components and Zag.
 *
 * A component imports `createZag` from this package and nothing from
 * `@zag-js/core`, `@zag-js/vanilla` or `@zag-js/solid`. Which runtime runs the
 * machines is decided on the first export line below, so a swap is a one-line
 * change.
 *
 * Reading order:
 * 1. this file, for what a component may use;
 * 2. `vanilla.ts`, where the body of `createZag` lists the flow step by step;
 * 3. `tests/adapter-contract.test.tsx`, the ten clauses any runtime must pass.
 */
export { createZag } from "./vanilla.js";
export type { Connect, ZagProps } from "./vanilla.js";
export { cssObject, normalizeProps, toSolidProps } from "./normalize-props.js";
export type { PropTypes } from "./normalize-props.js";

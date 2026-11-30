import type { JSX } from "@solidjs/web";
import type { NormalizeProps } from "@zag-js/types";

import { createNormalizer } from "@zag-js/types";

/** The element prop types a machine's `connect` returns when it runs on Solid. */
type PropTypes = JSX.IntrinsicElements & {
  // oxlint-disable-next-line typescript/no-explicit-any -- one getter serves every element type, as in @zag-js/solid
  element: JSX.HTMLAttributes<any>;
  style: JSX.CSSProperties;
};

type Dict = Record<string, unknown>;

/**
 * Translate the React-style props Zag emits into the names Solid expects.
 *
 * This is a pure function, so it is unit tested with no machine and no DOM.
 * It will:
 * - rename `onFocus` and `onBlur` to `onFocusIn` and `onFocusOut`, the
 *   bubbling pair Solid delegates;
 * - rename `onChange` to `onInput`, and `htmlFor` to `for`;
 * - hyphenate the keys of a `style` object;
 * - turn boolean `aria-*` values into strings.
 *
 * @param props - The props one of Zag's prop getters built.
 * @returns The same props under Solid's names.
 */
const toSolidProps = (props: Dict): Dict => {
  throw new Error(
    `not implemented: toSolidProps(${Object.keys(props).length} props)`,
  );
};

/** The normalizer handed to every machine's `connect`. */
const normalizeProps: NormalizeProps<PropTypes> =
  createNormalizer<PropTypes>(toSolidProps);

export { normalizeProps, toSolidProps };
export type { PropTypes };

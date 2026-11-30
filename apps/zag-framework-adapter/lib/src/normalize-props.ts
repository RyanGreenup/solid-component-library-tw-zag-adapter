import type { JSX } from "@solidjs/web";
import type { NormalizeProps } from "@zag-js/types";

import { createNormalizer } from "@zag-js/types";

/** The element prop types a machine's `connect` returns when it runs on Solid. */
type PropTypes = JSX.IntrinsicElements & {
  // oxlint-disable-next-line typescript/no-explicit-any -- one getter serves every element type, as in @zag-js/solid
  element: JSX.HTMLAttributes<any>;
  style: JSX.CSSProperties;
};

/** The normalizer a machine's `connect` takes, typed for Solid. */
type Normalize = NormalizeProps<PropTypes>;

type Dict = Record<string, unknown>;
type CssObject = Record<string, number | string>;

// Zag machines describe props in React's vocabulary. These are the names that
// differ in Solid.
const RENAMED: ReadonlyMap<string, string> = new Map([
  ["className", "class"],
  ["defaultChecked", "checked"],
  ["defaultValue", "value"],
  ["htmlFor", "for"],
  // focus/blur do not bubble; Solid delegates the bubbling pair instead.
  ["onBlur", "onFocusOut"],
  // React's onChange fires per keystroke, which is the DOM's input event.
  ["onChange", "onInput"],
  ["onDoubleClick", "onDblClick"],
  ["onFocus", "onFocusIn"],
]);

const hyphenated = new Map<string, string>();

/**
 * Hyphenate one CSS property name: `backgroundColor` to `background-color`.
 * Custom properties pass through.
 *
 * @param name - A camelCase property name, or a `--custom` one.
 * @returns The name as CSS writes it.
 */
const cssName = (name: string): string => {
  if (name.startsWith("--")) {
    return name;
  }
  const cached = hyphenated.get(name);
  if (cached !== undefined) {
    return cached;
  }
  const dashed = name.replaceAll(/[A-Z]/gu, (char) => `-${char.toLowerCase()}`);
  const result = dashed.startsWith("ms-") ? `-${dashed}` : dashed;
  hyphenated.set(name, result);
  return result;
};

/**
 * Turn a camelCase style object into the hyphenated one Solid's `style` takes.
 *
 * @param style - The style object a Zag prop getter built.
 * @returns The same declarations under hyphenated names.
 */
const cssObject = (style: Dict): CssObject => {
  const css: CssObject = {};
  for (const [name, value] of Object.entries(style)) {
    if (typeof value === "string" || typeof value === "number") {
      css[cssName(name)] = value;
    }
  }
  return css;
};

const isDict = (value: unknown): value is Dict =>
  typeof value === "object" && value !== null;

/**
 * Translate one prop. Most keep their value and at most change name; these
 * are the ones that do not.
 *
 * @param key - The prop's name as Zag emits it.
 * @param value - The prop's value.
 * @returns The Solid name and value, or `undefined` to drop the prop.
 */
const toSolidProp = (
  key: string,
  value: unknown,
): readonly [string, unknown] | undefined => {
  if (key.startsWith("aria-") && typeof value === "boolean") {
    // A false boolean attribute is removed, but aria-* needs the string.
    return [key, String(value)];
  }
  if (key === "readOnly" && value === false) {
    return undefined;
  }
  if (key === "style" && isDict(value)) {
    return [key, cssObject(value)];
  }
  if (key === "children") {
    return typeof value === "string" ? ["textContent", value] : undefined;
  }
  return [RENAMED.get(key) ?? key, value];
};

/**
 * Translate the React-style props Zag emits into the names Solid expects.
 *
 * This is a pure function, so it is unit tested with no machine and no DOM.
 * It:
 * - renames `onFocus` and `onBlur` to `onFocusIn` and `onFocusOut`, the
 *   bubbling pair Solid delegates;
 * - renames `onChange` to `onInput`, and `htmlFor` to `for`;
 * - hyphenates the keys of a `style` object;
 * - turns boolean `aria-*` values into strings;
 * - drops `readOnly: false`, and turns string `children` into `textContent`.
 *
 * @param props - The props one of Zag's prop getters built.
 * @returns The same props under Solid's names.
 */
const toSolidProps = (props: Dict): Dict => {
  const normalized: Dict = {};
  for (const [key, value] of Object.entries(props)) {
    const translated = toSolidProp(key, value);
    if (translated !== undefined) {
      const [name, next] = translated;
      normalized[name] = next;
    }
  }
  return normalized;
};

/** The normalizer handed to every machine's `connect`. */
const normalizeProps: Normalize = createNormalizer<PropTypes>(toSolidProps);

export { cssObject, normalizeProps, toSolidProps };
export type { Normalize, PropTypes };

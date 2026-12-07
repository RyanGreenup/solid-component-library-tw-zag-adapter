/**
 * The one rule for putting several sets of props on one element: a part's
 * defaults, what the caller passed, and what the machine wants.
 *
 * A spread cannot do it. A later spread replaces an earlier one whole, so the
 * machine's `onClick` silently drops the caller's, and its `style` and `ref`
 * drop theirs. `mergePartProps` is a pure function, so it is unit tested with no
 * machine and no DOM.
 */
import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

type Dict = Record<string, unknown>;
type Callback = (...args: unknown[]) => unknown;

/**
 * What a part passes to its `render` prop: the merged props, as an accessor
 * so that the element which spreads them stays in step.
 *
 * @example
 * <DialogTrigger render={(props) => <Button {...props()}>Open</Button>} />
 */
type RenderProp<Props> = (props: Accessor<Props>) => JSX.Element;

/**
 * A part takes either `children` for its own element or a `render` function
 * that draws another element, never both: the part's props carry no
 * children, so children given with `render` would be dropped without a word.
 * The element `render` draws supplies its own children.
 */
type RenderOrChildren<PartProps> =
  | { children?: JSX.Element; render?: undefined }
  | { children?: never; render: RenderProp<PartProps> };

const isCallback = (value: unknown): value is Callback =>
  typeof value === "function";

const isDict = (value: unknown): value is Dict =>
  typeof value === "object" && value !== null;

// `ref`, and any `on...` prop: when several sources set one, each runs.
const runsEveryValue = (key: string): boolean =>
  key === "ref" || key.startsWith("on");

// Solid's bound handler form, `[handler, data]`, calls `handler(data, event)`.
const isBoundHandler = (
  value: unknown,
): value is readonly [Callback, unknown] =>
  Array.isArray(value) && value.length === 2 && isCallback(value[0]);

// One function per pair, so the same pair always composes the same way.
const unboundHandlers = new WeakMap<object, Callback>();

/**
 * A handler or ref as one function, or `undefined` if it is neither a
 * function nor, for an `on...` prop, a bound `[handler, data]` pair.
 *
 * @param key - The prop's name.
 * @param value - The prop's value.
 * @returns The function to call, or `undefined`.
 */
const asCallback = (key: string, value: unknown): Callback | undefined => {
  if (isCallback(value)) {
    return value;
  }
  if (key === "ref" || !isBoundHandler(value)) {
    return undefined;
  }
  const cached = unboundHandlers.get(value);
  if (cached !== undefined) {
    return cached;
  }
  const [handler, data] = value;
  const unbound: Callback = (...args) => handler(data, ...args);
  unboundHandlers.set(value, unbound);
  return unbound;
};

// The composed function for each pair of inputs. Solid's spread calls a `ref`
// again whenever its identity changes, and rebinds a handler, so the same two
// inputs must give the same function back.
const composed = new WeakMap<Callback, WeakMap<Callback, Callback>>();

/**
 * One function that runs `earlier` and then `later`. `later` runs even if
 * `earlier` throws, so a caller's failing handler cannot stop the machine's;
 * the error still propagates.
 *
 * @param earlier - The less authoritative function, run first.
 * @param later - The more authoritative function, run second.
 * @returns The composed function, the same one for the same two inputs.
 */
const compose = (earlier: Callback, later: Callback): Callback => {
  let byLater = composed.get(earlier);
  if (byLater === undefined) {
    byLater = new WeakMap();
    composed.set(earlier, byLater);
  }
  const cached = byLater.get(later);
  if (cached !== undefined) {
    return cached;
  }
  const both: Callback = (...args) => {
    try {
      earlier(...args);
    } finally {
      later(...args);
    }
  };
  byLater.set(later, both);
  return both;
};

// `null` and `undefined` declarations are left out, as Solid leaves them out
// of a style object.
const toCssText = (style: Dict): string =>
  Object.entries(style)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => `${name}:${String(value)}`)
    .join(";");

// Declaration by declaration, the later one winning. CSS text is kept as text,
// where a later declaration wins as well.
const mergeStyle = (earlier: unknown, later: unknown): unknown => {
  if (isDict(earlier) && isDict(later)) {
    return { ...earlier, ...later };
  }
  const [first, second] = [earlier, later].map((style) =>
    isDict(style) ? toCssText(style) : String(style),
  );
  return `${first};${second}`;
};

// A `null` style is no style. For any other prop a `null` is kept: a later
// source may set one on purpose, to remove an attribute.
const isAbsent = (key: string, value: unknown): boolean =>
  value === undefined || (key === "style" && value === null);

const mergeValue = (key: string, earlier: unknown, later: unknown): unknown => {
  if (isAbsent(key, later)) {
    return earlier;
  }
  if (isAbsent(key, earlier)) {
    return later;
  }
  if (runsEveryValue(key)) {
    const first = asCallback(key, earlier);
    const second = asCallback(key, later);
    if (first !== undefined && second !== undefined) {
      return compose(first, second);
    }
  }
  return key === "style" ? mergeStyle(earlier, later) : later;
};

/**
 * Merge props for one element. Give the sources in rising order of authority:
 * a part's defaults, then the caller's props, then the machine's.
 *
 * - An `on...` handler or a `ref` that several sources set runs for each of
 *   them, in order, and each runs even if an earlier one throws. A handler
 *   may be a function or Solid's bound `[handler, data]` pair. The same
 *   inputs always give back the same composed function, so a spread does not
 *   rebind a handler or re-run a ref when nothing about it changed.
 * - `style` is merged declaration by declaration; the later source wins. A
 *   `null` style counts as none.
 * - Any other prop takes its last defined value, so the machine keeps its
 *   `id`, its ARIA state and its `data-state`.
 * - `children` is never copied and never read. A spread re-reads every prop
 *   when one changes, and a machine's props change whenever it publishes, so
 *   children carried in a spread would be built again each time, losing focus
 *   and any state inside them. Render them yourself, as the element's content.
 *
 * `class` gets no special rule: it takes its last defined value. A part that
 * joins classes keeps `class` out of the sources and sets it itself.
 *
 * Call it where the props are spread, so each read is tracked:
 *
 * @example
 * <button {...mergePartProps<ComponentProps<"button">>(rest, api.getTriggerProps())}>
 *   {props.children}
 * </button>
 *
 * @param sources - The props to merge, least authoritative first.
 * @returns One set of props, without `children`.
 */
const mergePartProps = <Props extends object>(
  ...sources: readonly (object | undefined)[]
): Omit<Props, "children"> => {
  const merged: Dict = {};
  for (const source of sources) {
    if (source !== undefined) {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- props are read by name
      const props = source as Dict;
      for (const key of Object.keys(props)) {
        if (key !== "children") {
          merged[key] = mergeValue(key, merged[key], props[key]);
        }
      }
    }
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the caller names the element these props are for
  return merged as Omit<Props, "children">;
};

export { mergePartProps };
export type { RenderOrChildren, RenderProp };

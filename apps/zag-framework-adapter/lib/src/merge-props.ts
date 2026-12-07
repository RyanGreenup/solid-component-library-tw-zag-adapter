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

const isCallback = (value: unknown): value is Callback =>
  typeof value === "function";

const isDict = (value: unknown): value is Dict =>
  typeof value === "object" && value !== null;

// `ref`, and any `on...` prop whose value is a function. Solid's other handler
// form, a `[handler, data]` pair, is not a function and is not composed.
const runsEveryValue = (key: string): boolean =>
  key === "ref" || key.startsWith("on");

const toCssText = (style: Dict): string =>
  Object.entries(style)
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

const mergeValue = (key: string, earlier: unknown, later: unknown): unknown => {
  if (later === undefined) {
    return earlier;
  }
  if (earlier === undefined) {
    return later;
  }
  if (runsEveryValue(key) && isCallback(earlier) && isCallback(later)) {
    return (...args: unknown[]): void => {
      earlier(...args);
      later(...args);
    };
  }
  return key === "style" ? mergeStyle(earlier, later) : later;
};

/**
 * Merge props for one element. Give the sources in rising order of authority:
 * a part's defaults, then the caller's props, then the machine's.
 *
 * - An `on...` handler or a `ref` that several sources set runs for each of
 *   them, in order.
 * - `style` is merged declaration by declaration; the later source wins.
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
export type { RenderProp };

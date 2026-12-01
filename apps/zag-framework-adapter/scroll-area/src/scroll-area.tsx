/**
 * A scroll area: a viewport that scrolls natively, with scrollbars drawn by
 * the design system in place of the browser's. Measuring overflow, tracking
 * the scroll position and dragging a thumb are `@zag-js/scroll-area`, so this
 * file is the machine behind `createZag` and the markup around it.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { createZag } from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine } from "@zag-js/scroll-area";
import { cn } from "cn";
import { createContext, omit, useContext } from "solid-js";
import { tv } from "tailwind-variants";

type Style = ComponentProps<"div">["style"];

interface ScrollAreaProps extends ComponentProps<"div"> {
  /** Fades the vertical edges that can still be scrolled towards. */
  scrollFade?: boolean | undefined;
  /**
   * Receives the element that scrolls. The root does not scroll, so code
   * that drives the scroll position from outside needs this one.
   */
  viewportRef?: ((element: HTMLDivElement) => void) | undefined;
}

interface ScrollAreaScrollbarProps extends ComponentProps<"div"> {
  /** Which axis the bar scrolls. Defaults to `vertical`. */
  orientation?: "horizontal" | "vertical" | undefined;
}

// oxlint-disable-next-line typescript/explicit-function-return-type -- the API's type is what `connect` returns for Solid's props; only inference names it
const createScrollArea = () => createZag(machine, connect, () => ({}));

/** The machine's API: `scrollTo`, `scrollToEdge`, the overflow and edge flags. */
type ScrollAreaApi = ReturnType<typeof createScrollArea>;

const ScrollAreaContext = createContext<ScrollAreaApi>();

/**
 * The scroll area the caller is inside.
 *
 * @returns The machine's API. Throws outside a `ScrollArea`.
 */
const useScrollArea = (): ScrollAreaApi => useContext(ScrollAreaContext);

const scrollAreaVariants = tv({
  base: [
    "h-full min-h-0 rounded-[inherit] outline-none scrollbar-none",
    // Keep the focus outline inside the clipped root.
    "focus-visible:outline-3 focus-visible:outline-ring/50 focus-visible:outline-solid focus-visible:-outline-offset-3",
  ],
  defaultVariants: { scrollFade: false },
  variants: {
    scrollFade: {
      true: [
        "data-overflow-y:not-data-at-top:mask-t-from-[calc(100%-var(--fade-size))]",
        "data-overflow-y:not-data-at-bottom:mask-b-from-[calc(100%-var(--fade-size))]",
        "transition-shadow motion-reduce:transition-none!",
      ],
    },
  },
});

const toCssText = (style: Exclude<Style, string | undefined>): string =>
  Object.entries(style)
    .map(([name, value]) => `${name}:${String(value)}`)
    .join(";");

// The machine styles the root (its size variables) and so may the caller. A
// later `style` in a spread replaces an earlier one whole, so join them here;
// the caller's declarations win.
const mergeStyle = (own: Style, theirs: Style): Style => {
  if (own === undefined || theirs === undefined) {
    return own ?? theirs;
  }
  if (typeof own === "string" || typeof theirs === "string") {
    const [first, second] = [own, theirs].map((style) =>
      typeof style === "string" ? style : toCssText(style),
    );
    return `${first};${second}`;
  }
  return { ...own, ...theirs };
};

/**
 * One scrollbar and its thumb. `ScrollArea` already includes both axes.
 *
 * @param props - Div props; `class` is merged with the bar's own.
 * @returns The scrollbar.
 */
const ScrollAreaScrollbar = (props: ScrollAreaScrollbarProps): JSX.Element => {
  const scrollArea = useScrollArea();
  const rest = omit(props, "class", "orientation");
  const orientation = (): "horizontal" | "vertical" =>
    props.orientation ?? "vertical";
  const vertical = (): boolean => orientation() === "vertical";
  return (
    <div
      data-slot="scroll-area-scrollbar"
      {...rest}
      {...scrollArea.getScrollbarProps({ orientation: orientation() })}
      class={cn(
        "data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-s data-vertical:border-s-transparent group/scrollbar flex touch-none select-none bg-transparent",
        "opacity-0 transition-opacity delay-300",
        "data-hover:opacity-100 data-hover:delay-0 data-hover:duration-100",
        "data-scrolling:opacity-100 data-scrolling:delay-0 data-scrolling:duration-100",
        vertical()
          ? "w-2 flex-col data-[orientation=vertical]:in-[[data-slot=scroll-area]:not([data-overflow-y])]:hidden"
          : "h-2 data-[orientation=horizontal]:in-[[data-slot=scroll-area]:not([data-overflow-x])]:hidden",
        "motion-reduce:transition-none!",
        props.class,
      )}
    >
      <div
        data-slot="scroll-area-thumb"
        {...scrollArea.getThumbProps({ orientation: orientation() })}
        class={cn(
          "relative shrink-0 rounded-full bg-foreground/8",
          "transition-[width,height,background-color] duration-150 ease-out",
          "group-hover/scrollbar:bg-foreground/12 data-hover:bg-foreground/12",
          vertical()
            ? "mx-auto my-0.5 w-1 group-hover/scrollbar:w-1.5 data-hover:w-1.5"
            : "mx-0.5 my-auto h-1 group-hover/scrollbar:h-1.5 data-hover:h-1.5",
          "motion-reduce:transition-none!",
        )}
      />
    </div>
  );
};

/**
 * A box whose content scrolls behind the design system's scrollbars. Give it
 * a height, or put it where a parent bounds it.
 *
 * @param props - Div props for the root, `scrollFade` and `viewportRef`.
 * @returns The scroll area.
 */
const ScrollArea = (props: ScrollAreaProps): JSX.Element => {
  const api = createScrollArea();
  const rest = omit(
    props,
    "scrollFade",
    "viewportRef",
    "class",
    "style",
    "children",
  );
  return (
    <ScrollAreaContext value={api}>
      <div
        data-slot="scroll-area"
        {...rest}
        {...api.getRootProps()}
        class={cn(
          "relative flex size-full min-h-0 flex-col overflow-hidden [--fade-size:1.5rem]",
          props.class,
        )}
        style={mergeStyle(api.getRootProps().style, props.style)}
      >
        <div
          data-slot="scroll-area-viewport"
          {...api.getViewportProps()}
          class={scrollAreaVariants({ scrollFade: props.scrollFade ?? false })}
          ref={(element: HTMLDivElement) => props.viewportRef?.(element)}
        >
          <div data-slot="scroll-area-content" {...api.getContentProps()}>
            {props.children}
          </div>
        </div>
        <ScrollAreaScrollbar orientation="vertical" />
        <ScrollAreaScrollbar orientation="horizontal" />
        <div data-slot="scroll-area-corner" {...api.getCornerProps()} />
      </div>
    </ScrollAreaContext>
  );
};

export { ScrollArea, ScrollAreaScrollbar, useScrollArea };
export type { ScrollAreaApi, ScrollAreaProps, ScrollAreaScrollbarProps };

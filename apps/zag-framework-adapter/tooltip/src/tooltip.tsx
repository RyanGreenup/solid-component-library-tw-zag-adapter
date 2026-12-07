/**
 * A tooltip, as parts. Opening after a delay, closing when the pointer leaves
 * or Escape is pressed, and placing the box beside its trigger are
 * `@zag-js/tooltip`, so this file is the machine behind `createZag`, a context
 * that hands it to the parts, and the markup.
 */
import type {
  Presence,
  RenderOrChildren,
} from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, Props } from "@zag-js/tooltip";

import {
  createPresence,
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { connect, machine } from "@zag-js/tooltip";
import { cn } from "cn";
import { Show, createContext, omit, useContext } from "solid-js";

/** The machine's props, and the parts. */
interface TooltipProps extends Partial<Omit<Props, "id">> {
  children?: JSX.Element;
  id?: string | undefined;
}

/** A running tooltip: what the parts read. */
interface TooltipContextValue {
  api: Api;
  presence: Presence;
}

const TooltipContext = createContext<TooltipContextValue>();

/**
 * The tooltip the calling part belongs to.
 *
 * @returns The nearest tooltip. Throws outside a `Tooltip`.
 */
const useTooltipContext = (): TooltipContextValue => useContext(TooltipContext);

/**
 * The root of a tooltip. It renders nothing itself: put a `TooltipTrigger`
 * and a `TooltipContent` inside. It opens at once and closes after 100ms,
 * above its trigger, unless `openDelay`, `closeDelay` or `positioning` say
 * otherwise.
 *
 * @param props - The machine's props and the parts.
 * @returns The parts.
 */
const Tooltip = (props: TooltipProps): JSX.Element => {
  const machineProps = omit(props, "children");
  const api = createZag(machine, connect, () => ({
    ...machineProps,
    closeDelay: props.closeDelay ?? 100,
    openDelay: props.openDelay ?? 0,
    positioning: {
      gutter: 4,
      placement: "top" as const,
      ...props.positioning,
    },
  }));
  // The box is in the DOM only while it shows or animates out.
  const presence = createPresence(() => ({
    lazyMount: true,
    present: api.open,
    unmountOnExit: true,
  }));
  return (
    <TooltipContext value={{ api, presence }}>{props.children}</TooltipContext>
  );
};

/** What a `render` function receives: a button's props, less its children. */
type TooltipTriggerPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * Button props, and `render`: another element, such as a `Button`, to draw in
 * place of the part's own `<button>`. Spread the props it is given onto that
 * element, which supplies its own children: a part takes `render` or
 * children, never both.
 */
type TooltipTriggerProps = Omit<ComponentProps<"button">, "children"> &
  RenderOrChildren<TooltipTriggerPartProps>;

/**
 * The element the tooltip describes. Hovering or focusing it opens the
 * tooltip.
 *
 * @param props - Button props, and `render`. Your handlers run before the
 *   machine's; the machine keeps `id`. Set the id with `ids` on `Tooltip`.
 * @returns The trigger.
 */
const TooltipTrigger = (props: TooltipTriggerProps): JSX.Element => {
  const tooltip = useTooltipContext();
  const rest = omit(props, "render");
  const merged = (): TooltipTriggerPartProps =>
    mergePartProps<ComponentProps<"button">>(
      { "data-slot": "tooltip-trigger" },
      rest,
      tooltip.api.getTriggerProps(),
    );
  return (
    <Show
      fallback={
        <button type="button" {...merged()}>
          {props.children}
        </button>
      }
      when={props.render}
    >
      {props.render?.(merged)}
    </Show>
  );
};

/**
 * The tooltip's box, with its portal, positioner and arrow. It is in the DOM
 * only while the tooltip is open or animating out.
 *
 * @param props - Div props for the box; `class` is added to the box's own.
 * @returns The box, in a portal.
 */
const TooltipContent = (props: ComponentProps<"div">): JSX.Element => {
  const tooltip = useTooltipContext();
  const rest = omit(props, "class");
  return (
    <Show when={tooltip.presence.mounted()}>
      <Portal>
        <div
          data-slot="tooltip-positioner"
          {...tooltip.api.getPositionerProps()}
          class="isolate z-50"
        >
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": "tooltip-content" },
              rest,
              tooltip.api.getContentProps(),
              // Last: they keep the box visible during its exit animation.
              tooltip.presence.props(),
            )}
            class={cn(
              "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md px-3 py-1.5 text-xs bg-foreground text-background",
              "motion-reduce:animate-none!",
              props.class,
            )}
          >
            {props.children}
            <div
              data-slot="tooltip-arrow"
              {...mergePartProps<ComponentProps<"div">>(
                {
                  style: {
                    "--arrow-background": "var(--foreground)",
                    "--arrow-size": "calc(1.5 * var(--spacing))",
                  },
                },
                tooltip.api.getArrowProps(),
              )}
            >
              <div {...tooltip.api.getArrowTipProps()} />
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
};

export { Tooltip, TooltipContent, TooltipTrigger, useTooltipContext };
export type {
  TooltipContextValue,
  TooltipProps,
  TooltipTriggerPartProps,
  TooltipTriggerProps,
};

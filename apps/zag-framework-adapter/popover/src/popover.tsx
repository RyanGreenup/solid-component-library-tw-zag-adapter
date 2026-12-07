/**
 * A popover, as parts. Opening from its trigger, closing on Escape or an
 * outside press, trapping focus when modal, and placing the box beside its
 * trigger are `@zag-js/popover`, so this file is the machine behind
 * `createZag`, a context that hands it to the parts, and the markup. The parts
 * and their classes follow nov-14's `ui-popover`, which ran the same machine
 * through Ark UI.
 */
import type {
  Presence,
  RenderOrChildren,
} from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, Props } from "@zag-js/popover";

import XIcon from "@lucide/solid/icons/x";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  createPresence,
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { ScrollArea } from "@ryangreenup/zag-framework-adapter-scroll-area";
import { Portal } from "@solidjs/web";
import { connect, machine } from "@zag-js/popover";
import { cn } from "cn";
import { Show, children, createContext, omit, useContext } from "solid-js";

/** The machine's props, and the parts. */
interface PopoverProps extends Partial<Omit<Props, "id">> {
  children?: JSX.Element;
  id?: string | undefined;
}

/** A running popover: what the parts read. */
interface PopoverContextValue {
  api: Api;
  presence: Presence;
}

/** What a `render` function receives: a button's props, less its children. */
type PopoverButtonPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * Button props, and `render`: another element, such as a `Button`, to draw in
 * place of the part's own `<button>`. Spread the props it is given onto that
 * element, which supplies its own children: a part takes `render` or
 * children, never both.
 */
type PopoverButtonProps = Omit<ComponentProps<"button">, "children"> &
  RenderOrChildren<PopoverButtonPartProps>;

const PopoverContext = createContext<PopoverContextValue>();

/**
 * The popover the calling part belongs to.
 *
 * @returns The nearest popover. Throws outside a `Popover`.
 */
const usePopover = (): PopoverContextValue => useContext(PopoverContext);

/**
 * The root of a popover. It renders nothing itself: put a `PopoverTrigger`
 * and a `PopoverContent` inside. It is modal unless `modal` is false: focus
 * stays in the box and the rest of the page is inert while it is open.
 *
 * @param props - The machine's props and the parts.
 * @returns The parts.
 */
const Popover = (props: PopoverProps): JSX.Element => {
  const machineProps = omit(props, "children");
  const api = createZag(machine, connect, () => ({
    modal: true,
    ...machineProps,
  }));
  // The box is in the DOM only while it shows or animates out.
  const presence = createPresence(() => ({
    lazyMount: true,
    present: api.open,
    unmountOnExit: true,
  }));
  return (
    <PopoverContext value={{ api, presence }}>{props.children}</PopoverContext>
  );
};

/**
 * A button wired to the machine, or the element `render` draws in its place.
 *
 * @param props - Button props, `render`, the part's slot and its machine
 *   props.
 * @returns The button.
 */
const ButtonPart = (
  props: PopoverButtonProps & {
    machineProps: () => PopoverButtonPartProps;
    slot: string;
  },
): JSX.Element => {
  const rest = omit(props, "render", "machineProps", "slot");
  const merged = (): PopoverButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      { "data-slot": props.slot },
      rest,
      props.machineProps(),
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
 * The element that opens and closes the popover.
 *
 * @param props - Button props, and `render`. Your handlers run before the
 *   machine's; the machine keeps `id`. Set the id with `ids` on `Popover`.
 * @returns The trigger.
 */
const PopoverTrigger = (props: PopoverButtonProps): JSX.Element => {
  const popover = usePopover();
  return (
    <ButtonPart
      {...props}
      machineProps={() => popover.api.getTriggerProps()}
      slot="popover-trigger"
    />
  );
};

/**
 * A button that closes the popover. Its text names it, as with "Save" or
 * "Cancel": the machine's own label for it is dropped.
 *
 * @param props - Button props, and `render`.
 * @returns The button.
 */
const PopoverClose = (props: PopoverButtonProps): JSX.Element => {
  const popover = usePopover();
  return (
    <ButtonPart
      {...props}
      machineProps={() => ({
        ...popover.api.getCloseTriggerProps(),
        // Undefined leaves the caller's label, if any, in place.
        "aria-label": undefined,
      })}
      slot="popover-close"
    />
  );
};

/**
 * The arrow that points from the box to its trigger. Put it first inside
 * `PopoverContent`.
 *
 * @returns The arrow.
 */
const PopoverArrow = (): JSX.Element => {
  const popover = usePopover();
  return (
    <div
      data-slot="popover-arrow"
      {...mergePartProps<ComponentProps<"div">>(
        {
          style: {
            "--arrow-background": "var(--popover)",
            "--arrow-size": "calc(1.5 * var(--spacing))",
          },
        },
        popover.api.getArrowProps(),
      )}
    >
      {/* Physical top and left borders keep the tip right in RTL layouts. */}
      <div {...popover.api.getArrowTipProps()} class="border-t border-l" />
    </div>
  );
};

interface PopoverContentProps extends ComponentProps<"div"> {
  /** Show a close button at the end of the top edge. Defaults to false. */
  showCloseButton?: boolean | undefined;
}

/**
 * The popover's box, with its portal and positioner. It is in the DOM only
 * while the popover is open or animating out.
 *
 * @param props - Div props for the box, and `showCloseButton`; `class` is
 *   added to the box's own.
 * @returns The box, in a portal.
 */
const PopoverContent = (props: PopoverContentProps): JSX.Element => {
  const popover = usePopover();
  const rest = omit(props, "class", "children", "showCloseButton");
  return (
    <Show when={popover.presence.mounted()}>
      <Portal>
        <div
          data-slot="popover-positioner"
          {...popover.api.getPositionerProps()}
          class="isolate z-50"
        >
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": "popover-content" },
              rest,
              popover.api.getContentProps(),
              // Last: they keep the box visible during its exit animation.
              popover.presence.props(),
            )}
            class={cn(
              "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95",
              "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
              "ring-foreground/10 relative flex flex-col gap-2.5 rounded-lg p-2.5 text-sm shadow-md ring-1 duration-100",
              "z-50 w-72 max-w-[calc(100vw-2rem)] origin-(--transform-origin) outline-hidden",
              "motion-reduce:animate-none!",
              props.class,
            )}
          >
            {props.children}
            <Show when={props.showCloseButton ?? false}>
              <PopoverClose
                render={(close) => (
                  <Button
                    {...close()}
                    aria-label="Close"
                    class="absolute inset-e-2 top-2 opacity-64 hover:opacity-100"
                    size="icon-sm"
                    variant="ghost"
                  >
                    <XIcon aria-hidden="true" />
                  </Button>
                )}
              />
            </Show>
          </div>
        </div>
      </Portal>
    </Show>
  );
};

/**
 * The popover's accessible name.
 *
 * @param props - Heading props; `class` is added to the title's own.
 * @returns The heading.
 */
const PopoverTitle = (props: ComponentProps<"h2">): JSX.Element => {
  const popover = usePopover();
  const rest = omit(props, "class", "children");
  return (
    <h2
      {...mergePartProps<ComponentProps<"h2">>(
        { "data-slot": "popover-title" },
        rest,
        popover.api.getTitleProps(),
      )}
      class={cn("font-medium", props.class)}
    >
      {props.children}
    </h2>
  );
};

/**
 * The popover's accessible description.
 *
 * @param props - Paragraph props; `class` is added to the description's own.
 * @returns The paragraph.
 */
const PopoverDescription = (props: ComponentProps<"p">): JSX.Element => {
  const popover = usePopover();
  const rest = omit(props, "class", "children");
  return (
    <p
      {...mergePartProps<ComponentProps<"p">>(
        { "data-slot": "popover-description" },
        rest,
        popover.api.getDescriptionProps(),
      )}
      class={cn("text-muted-foreground", props.class)}
    >
      {props.children}
    </p>
  );
};

interface PopoverHeaderProps extends Omit<ComponentProps<"div">, "title"> {
  description?: string | undefined;
  title?: string | undefined;
}

/**
 * The top of the box. Give it `title` and `description`, or children; a child
 * that is plain text becomes the title.
 *
 * @param props - Div props, and the two texts.
 * @returns The header.
 */
const PopoverHeader = (props: PopoverHeaderProps): JSX.Element => {
  const rest = omit(props, "class", "title", "description", "children");
  const resolved = children(() => props.children);
  return (
    <div
      data-slot="popover-header"
      {...rest}
      class={cn("flex flex-col gap-0.5 text-sm", props.class)}
    >
      <Show when={props.title}>
        <PopoverTitle>{props.title}</PopoverTitle>
      </Show>
      <Show when={props.description}>
        <PopoverDescription>{props.description}</PopoverDescription>
      </Show>
      <Show
        fallback={resolved()}
        when={
          (props.title === undefined || props.title === "") &&
          typeof resolved() === "string"
        }
      >
        <PopoverTitle>{resolved()}</PopoverTitle>
      </Show>
    </div>
  );
};

/**
 * The popover's main content, in a scroll area: it scrolls when the box runs
 * out of height.
 *
 * @param props - Div props; `class` is added to the body's own.
 * @returns The body.
 */
const PopoverBody = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <ScrollArea class="min-h-0 flex-1">
      <div
        data-slot="popover-body"
        {...rest}
        class={cn(
          "flex-1",
          "in-[[data-slot=popover-content]:has([data-slot=popover-header])]:pt-1",
          "in-[[data-slot=popover-content]:has([data-slot=popover-footer]:not(.border-t))]:pb-1",
          props.class,
        )}
      >
        {props.children}
      </div>
    </ScrollArea>
  );
};

/**
 * The bar of actions along the bottom of the box.
 *
 * @param props - Div props; `class` is added to the footer's own.
 * @returns The footer.
 */
const PopoverFooter = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      data-slot="popover-footer"
      {...rest}
      class={cn(
        "-mx-2.5 -mb-2.5 flex flex-col-reverse gap-2 rounded-b-lg border-t bg-muted/64 p-2.5 sm:flex-row sm:justify-end",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

export {
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  usePopover,
};
export type {
  PopoverButtonPartProps,
  PopoverButtonProps,
  PopoverContentProps,
  PopoverContextValue,
  PopoverHeaderProps,
  PopoverProps,
};

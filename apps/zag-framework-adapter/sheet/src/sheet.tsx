/**
 * A sheet: a dialog that slides in from an edge of the screen. It has no
 * machine of its own. The root, the title, the description and the close
 * button are the dialog's, so focus, dismissal and scroll lock are too. This
 * file is the box on its edge and the scrim behind it.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogTitle,
  useDialogContext,
} from "@ryangreenup/zag-framework-adapter-dialog";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { cn } from "cn";
import { Show, omit } from "solid-js";

/** The edge of the screen a sheet is on. */
type SheetSide = "bottom" | "left" | "right" | "top";

/**
 * The root of a sheet. It renders nothing itself: put a `SheetContent`
 * inside. It takes the props of `Dialog`, among them `open` with
 * `onOpenChange`.
 */
const Sheet: typeof Dialog = Dialog;

interface SheetContentProps extends ComponentProps<"div"> {
  /** Show the top-corner close button. Defaults to true. */
  showCloseButton?: boolean | undefined;
  /** The edge the sheet is on. Defaults to `right`. */
  side?: SheetSide | undefined;
}

/**
 * The sheet's box, with its portal, scrim and corner close button. It is in
 * the DOM only while the sheet is open or animating out.
 *
 * @param props - Div props for the box, `side` and `showCloseButton`.
 * @returns The box, in a portal.
 */
const SheetContent = (props: SheetContentProps): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "showCloseButton", "side", "class");
  const side = (): SheetSide => props.side ?? "right";
  return (
    <Show when={dialog.presence.mounted()}>
      <Portal>
        <Show when={dialog.api.modal}>
          <div
            data-slot="sheet-overlay"
            {...dialog.api.getBackdropProps()}
            class="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/10 duration-200 supports-backdrop-filter:backdrop-blur-xs motion-reduce:animate-none!"
          />
        </Show>
        <div
          data-side={side()}
          data-slot="sheet-positioner"
          {...dialog.api.getPositionerProps()}
          class="fixed inset-0 z-50 h-svh w-screen overflow-hidden"
        >
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": "sheet-content" },
              rest,
              dialog.api.getContentProps(),
              // Last: they keep the box visible during its exit animation,
              // which the machine's own `hidden` would cut short.
              dialog.presence.props(),
            )}
            class={cn(
              "bg-popover text-popover-foreground fixed z-50 flex flex-col gap-4 bg-clip-padding text-sm shadow-lg outline-none duration-200 ease-in-out",
              "data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t",
              "data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b",
              "data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:sm:max-w-sm",
              "data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:sm:max-w-sm",
              "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
              "data-[side=bottom]:data-open:slide-in-from-bottom-10 data-[side=bottom]:data-closed:slide-out-to-bottom-10",
              "data-[side=top]:data-open:slide-in-from-top-10 data-[side=top]:data-closed:slide-out-to-top-10",
              "data-[side=left]:data-open:slide-in-from-left-10 data-[side=left]:data-closed:slide-out-to-left-10",
              "data-[side=right]:data-open:slide-in-from-right-10 data-[side=right]:data-closed:slide-out-to-right-10",
              "motion-reduce:animate-none!",
              props.class,
            )}
            data-side={side()}
          >
            {props.children}
            <Show when={props.showCloseButton ?? true}>
              <DialogClose
                render={(close) => (
                  <Button
                    {...close()}
                    class="absolute! top-3 end-3"
                    data-slot="sheet-close"
                    size="icon-sm"
                    variant="ghost"
                  >
                    <svg
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      viewBox="0 0 24 24"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                    <span class="sr-only">Close</span>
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

interface SheetHeaderProps extends Omit<ComponentProps<"div">, "title"> {
  /** The sheet's accessible description. */
  description?: string | undefined;
  /** The sheet's accessible name. */
  title?: string | undefined;
}

/**
 * The top of the box. `title` and `description` name and describe the sheet
 * to assistive technology; pass `class="sr-only"` to keep them off the screen.
 *
 * @param props - Div props, and the two texts.
 * @returns The header.
 */
const SheetHeader = (props: SheetHeaderProps): JSX.Element => {
  const rest = omit(props, "class", "title", "description", "children");
  return (
    <div
      data-slot="sheet-header"
      {...rest}
      class={cn("flex flex-col gap-0.5 p-4", props.class)}
    >
      <Show when={props.title}>
        <DialogTitle data-slot="sheet-title">{props.title}</DialogTitle>
      </Show>
      <Show when={props.description}>
        <DialogDescription data-slot="sheet-description">
          {props.description}
        </DialogDescription>
      </Show>
      {props.children}
    </div>
  );
};

export { Sheet, SheetContent, SheetHeader };
export type { SheetContentProps, SheetHeaderProps, SheetSide };

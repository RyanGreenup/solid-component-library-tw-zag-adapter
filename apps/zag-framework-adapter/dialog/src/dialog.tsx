/**
 * A dialog, as parts. A dialog is sequencing: trap focus, hide the rest of the
 * page, lock scroll, dismiss in layer order and put focus back.
 * `@zag-js/dialog` already does that, so this file is the machine behind
 * `createZag`, a context that hands it to the parts, and the markup. It holds
 * no state of its own.
 *
 * The parts that only arrange content (header, body, footer) are in
 * `dialog-parts.tsx`. The look of the scrim and the box is in
 * `dialog-variants.ts`.
 */
import type {
  Presence,
  RenderProp,
} from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, Props } from "@zag-js/dialog";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  createPresence,
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { connect, machine } from "@zag-js/dialog";
import { cn } from "cn";
import { Show, createContext, omit, useContext } from "solid-js";

import type { DialogSize } from "./dialog-variants.js";

import {
  dialogContentVariants,
  dialogOverlayVariants,
} from "./dialog-variants.js";

// Each part puts its props on its element with `mergePartProps`: the part's
// defaults, then the caller's props, then the machine's. See that function for
// the rule, and for why children are rendered apart from the spread.

/** The machine's props, and when the content is in the DOM. */
interface UseDialogProps extends Partial<Omit<Props, "id">> {
  id?: string | undefined;
  /** Do not mount the content until it first opens. Defaults to true. */
  lazyMount?: boolean | undefined;
  /** Unmount the content once it has closed. Defaults to true. */
  unmountOnExit?: boolean | undefined;
}

/** A running dialog: what `useDialog` returns and the parts read. */
interface UseDialogReturn {
  api: Api;
  presence: Presence;
}

/**
 * Run a dialog machine. Use it with `DialogRootProvider` when something
 * outside the parts needs the dialog's API; otherwise use `Dialog`.
 *
 * @param props - The machine's props. Reads are tracked, so pass a component's
 *   props object to keep the dialog in step with them.
 * @returns The dialog, to pass to `DialogRootProvider`.
 */
const useDialog = (props: UseDialogProps = {}): UseDialogReturn => {
  const machineProps = omit(props, "lazyMount", "unmountOnExit");
  const api = createZag(machine, connect, () => ({
    ...machineProps,
    // A nonmodal dialog leaves the page behind it usable, scrolling included.
    preventScroll: props.preventScroll ?? props.modal ?? true,
  }));
  // Keeps the box mounted while it animates out. The backdrop does not wait:
  // it is hidden as soon as the dialog closes.
  const presence = createPresence(() => ({
    lazyMount: props.lazyMount ?? true,
    present: api.open,
    unmountOnExit: props.unmountOnExit ?? true,
  }));
  return { api, presence };
};

const DialogRootContext = createContext<UseDialogReturn>();

/**
 * The dialog the calling part belongs to.
 *
 * @returns The nearest dialog. Throws outside a `Dialog` or
 *   `DialogRootProvider`.
 */
const useDialogContext = (): UseDialogReturn => useContext(DialogRootContext);

interface DialogRootProviderProps {
  children?: JSX.Element;
  /** What `useDialog` returned. */
  value: UseDialogReturn;
}

/**
 * Hand a dialog from `useDialog` to the parts inside.
 *
 * @param props - The dialog and the parts.
 * @returns The parts.
 */
const DialogRootProvider = (props: DialogRootProviderProps): JSX.Element => (
  // oxlint-disable-next-line solid/reactivity -- a dialog is handed over once; its own parts are what change
  <DialogRootContext value={props.value}>{props.children}</DialogRootContext>
);

interface DialogProps extends UseDialogProps {
  children?: JSX.Element;
}

/**
 * The root of a dialog. It renders nothing itself: put a `DialogTrigger` and a
 * `DialogContent` inside. Modal by default; `open` controls it, `defaultOpen`
 * sets where it starts.
 *
 * @param props - The machine's props and the parts.
 * @returns The parts.
 */
const Dialog = (props: DialogProps): JSX.Element => {
  const dialog = useDialog(omit(props, "children"));
  return (
    <DialogRootProvider value={dialog}>{props.children}</DialogRootProvider>
  );
};

// The props the machine sets on a button part that a caller's value cannot
// join. `mergePartProps` runs both handlers and merges both styles, but any other
// prop takes the machine's value, so a caller's would be dropped without a
// word. The part's type refuses them instead. Set them on `Dialog`: `ids` for
// the ids, `dir` for the direction. `tests/owned-props.test.tsx` holds each
// list to what the machine returns, so a Zag upgrade cannot drift from it.
const TRIGGER_OWNED_PROPS = [
  "aria-controls",
  "aria-expanded",
  "aria-haspopup",
  "dir",
  "id",
  "type",
] as const;
const CLOSE_OWNED_PROPS = ["dir", "type"] as const;

/** What a `render` function receives: a button's props, less its children. */
type DialogButtonPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * A button part's props: a button's, with the machine's own refused. `never`
 * and not only `Omit`, which lets a hyphenated JSX attribute such as
 * `aria-expanded` through unchecked.
 */
type ButtonPartProps<Owned extends string> = Omit<
  ComponentProps<"button">,
  Owned
> &
  Partial<Record<Owned, never>> & {
    /**
     * Render another element in place of the part's own `<button>`, such as a
     * `Button`. Spread the props it is given onto that element, which supplies
     * its own children.
     */
    render?: RenderProp<DialogButtonPartProps> | undefined;
  };

type DialogTriggerProps = ButtonPartProps<(typeof TRIGGER_OWNED_PROPS)[number]>;

type DialogCloseProps = ButtonPartProps<(typeof CLOSE_OWNED_PROPS)[number]>;

/**
 * The button that opens the dialog. Unstyled: pass `class`, or `render` a
 * `Button`.
 *
 * @param props - Button props, and `render`. Your handlers run before the
 *   machine's, and `event.preventDefault()` in your `onClick` stops it
 *   opening. The machine owns `id`, `type`, `dir` and the ARIA state: set
 *   `ids` and `dir` on `Dialog`.
 * @returns The button.
 */
const DialogTrigger = (props: DialogTriggerProps): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "render");
  const merged = (): DialogButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      { "data-slot": "dialog-trigger" },
      rest,
      dialog.api.getTriggerProps(),
    );
  return (
    <Show
      fallback={<button {...merged()}>{props.children}</button>}
      when={props.render}
    >
      {props.render?.(merged)}
    </Show>
  );
};

/**
 * A button that closes the dialog. Unstyled: pass `class`, or `render` a
 * `Button`.
 *
 * @param props - Button props, and `render`. Your handlers run before the
 *   machine's, and `event.preventDefault()` in your `onClick` keeps the
 *   dialog open. The machine owns `type` and `dir`.
 * @returns The button.
 */
const DialogClose = (props: DialogCloseProps): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "render");
  const merged = (): DialogButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      { "data-slot": "dialog-close" },
      rest,
      dialog.api.getCloseTriggerProps(),
    );
  return (
    <Show
      fallback={<button {...merged()}>{props.children}</button>}
      when={props.render}
    >
      {props.render?.(merged)}
    </Show>
  );
};

/**
 * The scrim behind a modal dialog. Renders nothing for a nonmodal one.
 * `DialogContent` already includes it.
 *
 * @param props - Div props; `class` is added to the scrim's own.
 * @returns The scrim.
 */
const DialogOverlay = (props: ComponentProps<"div">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class");
  return (
    <Show when={dialog.api.modal}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "dialog-overlay" },
          rest,
          dialog.api.getBackdropProps(),
        )}
        class={cn(dialogOverlayVariants(), props.class)}
      >
        {props.children}
      </div>
    </Show>
  );
};

/**
 * The viewport-fixed wrapper that centres the box. `DialogContent` already
 * includes it.
 *
 * @param props - Div props; `class` is added to the wrapper's own.
 * @returns The wrapper.
 */
const DialogPositioner = (props: ComponentProps<"div">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "dialog-positioner" },
        rest,
        dialog.api.getPositionerProps(),
      )}
      class={cn(
        "z-50 grid grid-rows-[1fr_auto_1fr] justify-items-center p-4 fixed inset-0 h-svh w-screen",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

interface DialogContentProps extends ComponentProps<"div"> {
  /** Stick the dialog to the bottom of small screens. Defaults to true. */
  bottomStickOnMobile?: boolean | undefined;
  /** Classes for the viewport-fixed positioner. */
  positionerClassName?: string | undefined;
  /** Show the top-corner close button. Defaults to true. */
  showCloseButton?: boolean | undefined;
  /** The widest the box gets. Defaults to `md`. */
  size?: DialogSize | undefined;
}

/**
 * The dialog box, with its portal, scrim, positioner and corner close button.
 * It is in the DOM only while the dialog is open or animating out.
 *
 * @param props - Div props for the box, and the options above.
 * @returns The box, in a portal.
 */
const DialogContent = (props: DialogContentProps): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(
    props,
    "showCloseButton",
    "bottomStickOnMobile",
    "positionerClassName",
    "size",
    "class",
  );
  const sticks = (): boolean => props.bottomStickOnMobile ?? true;
  return (
    <Show when={dialog.presence.mounted()}>
      <Portal>
        <DialogOverlay />
        <DialogPositioner
          class={cn(
            sticks() && "max-sm:grid-rows-[1fr_auto] max-sm:p-0 max-sm:pt-12",
            props.positionerClassName,
          )}
        >
          <div
            {...mergePartProps<ComponentProps<"div">>(
              { "data-slot": "dialog-content" },
              rest,
              dialog.api.getContentProps(),
              // Last: they keep the box visible during its exit animation,
              // which the machine's own `hidden` would cut short.
              dialog.presence.props(),
            )}
            class={cn(
              dialogContentVariants({
                bottomStickOnMobile: sticks(),
                size: props.size ?? "md",
              }),
              props.class,
            )}
          >
            {props.children}
            <Show when={props.showCloseButton ?? true}>
              <DialogClose
                render={(close) => (
                  <Button
                    {...close()}
                    class="absolute! top-2 end-2"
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
        </DialogPositioner>
      </Portal>
    </Show>
  );
};

export {
  CLOSE_OWNED_PROPS,
  Dialog,
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPositioner,
  DialogRootProvider,
  DialogTrigger,
  TRIGGER_OWNED_PROPS,
  useDialog,
  useDialogContext,
};
export type {
  DialogCloseProps,
  DialogContentProps,
  DialogProps,
  DialogRootProviderProps,
  DialogTriggerProps,
  UseDialogProps,
  UseDialogReturn,
};

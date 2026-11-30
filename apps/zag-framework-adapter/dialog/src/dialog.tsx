/**
 * A modal dialog. A modal is sequencing: trap focus, hide the rest of the
 * page, lock scroll, dismiss in layer order and put focus back.
 * `@zag-js/dialog` already does that, so this file is the machine behind
 * `createZag` and the markup around it. It holds no state of its own.
 */
import type { JSX } from "@solidjs/web";

import {
  createPresence,
  createZag,
} from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { connect, machine } from "@zag-js/dialog";
import { Show } from "solid-js";

interface DialogProps {
  children?: JSX.Element;
  /**
   * Added to the dialog box. A CSS animation on `[data-state=closed]` plays
   * before the box leaves the DOM.
   */
  class?: string | undefined;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean | undefined;
  description?: JSX.Element;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Controlled open state. Leave undefined to let the dialog own it. */
  open?: boolean | undefined;
  title: JSX.Element;
  /** Label of the button that opens the dialog. */
  trigger: JSX.Element;
}

/**
 * A modal dialog: focus is trapped inside, Escape and outside clicks close it.
 *
 * It ships no styles. Every part carries `data-scope="dialog"` and a
 * `data-part` (`trigger`, `backdrop`, `positioner`, `content`, `title`,
 * `description`, `close-trigger`) to style against.
 *
 * @param props - The dialog's props.
 * @returns The trigger button, and the dialog itself in a portal while open.
 */
const Dialog = (props: DialogProps): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    defaultOpen: props.defaultOpen,
    onOpenChange: (details) => props.onOpenChange?.(details.open),
    open: props.open,
  }));
  // Keeps the box mounted while it animates out. The backdrop does not wait:
  // it is hidden as soon as the dialog closes.
  const presence = createPresence(() => ({
    lazyMount: true,
    present: api.open,
    unmountOnExit: true,
  }));

  return (
    <>
      <button {...api.getTriggerProps()}>{props.trigger}</button>
      <Show when={presence.mounted()}>
        <Portal>
          <div {...api.getBackdropProps()} />
          <div {...api.getPositionerProps()}>
            <div
              {...api.getContentProps()}
              {...presence.props()}
              class={props.class}
            >
              <h2 {...api.getTitleProps()}>{props.title}</h2>
              <Show when={props.description}>
                <p {...api.getDescriptionProps()}>{props.description}</p>
              </Show>
              <div>{props.children}</div>
              <button {...api.getCloseTriggerProps()}>Close</button>
            </div>
          </div>
        </Portal>
      </Show>
    </>
  );
};

export { Dialog };
export type { DialogProps };

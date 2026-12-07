/**
 * Exit animations, on Zag's presence machine behind `createZag`.
 *
 * An exit animation is sequencing: keep the node mounted while it closes, read
 * which animation runs, wait for its end or its cancel, and handle reopening
 * part way. `@zag-js/presence` already does that.
 */
import type { Accessor } from "solid-js";

import { connect, machine } from "@zag-js/presence";
import { createMemo } from "solid-js";

import { createZag } from "./vanilla.js";

interface PresenceOptions {
  /** Do not mount the content until it is first shown. */
  lazyMount?: boolean | undefined;
  /** Called when the exit animation has ended, or at once without one. */
  onExitComplete?: (() => void) | undefined;
  /** Whether the content should show. Usually the component's open state. */
  present: boolean;
  /**
   * Unmount the content once its exit animation ends. Otherwise keep it,
   * hidden.
   */
  unmountOnExit?: boolean | undefined;
}

/** What `Presence.props` returns, to spread onto the animated element. */
interface PresenceProps {
  "data-state": "closed" | "open";
  hidden: boolean;
  /** The element the machine watches for its animations. */
  ref: (element: HTMLElement) => void;
}

interface Presence {
  /** False once the content should leave the DOM: render nothing then. */
  mounted: Accessor<boolean>;
  /**
   * Spread onto the animated element, after the machine's part props: they
   * keep it visible during its exit animation, which a machine's own `hidden`
   * would cut short.
   */
  props: () => PresenceProps;
}

/**
 * Keep content mounted while it animates out. Style the exit with a CSS
 * animation on `[data-state=closed]`: the content stays in the DOM until it
 * ends, then unmounts (with `unmountOnExit`) or is hidden.
 *
 * Content with no exit animation leaves one animation frame after `present`
 * turns false.
 *
 * @example
 * const presence = createPresence(() => ({ present: api.open }));
 * return (
 *   <Show when={presence.mounted()}>
 *     <div {...api.getContentProps()} {...presence.props()} />
 *   </Show>
 * );
 *
 * @param options - The options, as an accessor so each read is tracked.
 * @returns Whether to render the content, and the props to spread onto it.
 */
const createPresence = (options: Accessor<PresenceOptions>): Presence => {
  // One memo per option: `options` usually reads a whole machine API, so it
  // re-runs on every change there. The memos pass on only real changes, and
  // the presence machine sees new props only when `present` flips.
  const present = createMemo(() => options().present);
  const onExitComplete = createMemo(() => options().onExitComplete);
  const api = createZag(machine, connect, () => ({
    onExitComplete: onExitComplete(),
    present: present(),
  }));

  // Whether the content has ever been shown, for lazyMount. A memo over its
  // own previous value, so nothing is written during a computation.
  const wasPresent = createMemo<boolean>(
    (previous) => previous === true || api.present,
  );

  const mounted = createMemo(() => {
    if (api.present) {
      return true;
    }
    return wasPresent()
      ? options().unmountOnExit !== true
      : options().lazyMount !== true;
  });

  // One ref for the life of the presence. Solid's spread calls a ref again
  // whenever its identity changes, so a new ref on every read would hand the
  // machine its node on every publish, and run a caller's ref merged with it
  // (`mergePartProps`) each time too. The ref calls the `setNode` that
  // `props` last read: it is read there, in the spread's tracking scope,
  // because a read inside the ref callback would be an untracked store read.
  // A plain object, not a signal, so the read writes nothing reactive.
  const latest: { setNode?: (element: HTMLElement) => void } = {};
  const ref = (element: HTMLElement): void => {
    latest.setNode?.(element);
  };

  return {
    mounted,
    props: () => {
      latest.setNode = api.setNode;
      return {
        "data-state": present() ? "open" : "closed",
        hidden: !api.present,
        ref,
      };
    },
  };
};

export { createPresence };
export type { Presence, PresenceOptions, PresenceProps };

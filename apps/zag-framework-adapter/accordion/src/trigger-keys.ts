/**
 * Keyboard focus for the triggers. Zag 1's accordion moved focus between
 * triggers with the arrow keys, Home and End; at Zag 2.0.0-next.4 the machine
 * handles no keys, so the trigger calls `moveFocus` itself.
 */

const ROOT_SELECTOR = "[data-accordion-root]";
const TRIGGER_SELECTOR = "[data-accordion-item-trigger]";

/** Which way a key moves focus through the triggers. */
type Step = "first" | "last" | "next" | "previous";

/**
 * The arrow keys that move focus back and forward.
 *
 * @param horizontal - Whether the triggers run in a row.
 * @param rtl - Whether the text runs right to left.
 * @returns The back key, then the forward key.
 */
const arrowsFor = (horizontal: boolean, rtl: boolean): [string, string] => {
  if (!horizontal) {
    return ["ArrowUp", "ArrowDown"];
  }
  return rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
};

/**
 * The step a key takes, if any. Arrow keys follow the orientation, and in a
 * right-to-left horizontal accordion the left arrow moves forward.
 *
 * @param key - The pressed key.
 * @param horizontal - Whether the triggers run in a row.
 * @param rtl - Whether the text runs right to left.
 * @returns The step, or undefined for a key that does not move focus.
 */
const stepFor = (
  key: string,
  horizontal: boolean,
  rtl: boolean,
): Step | undefined => {
  const [back, forward] = arrowsFor(horizontal, rtl);
  const steps: Record<string, Step> = {
    End: "last",
    Home: "first",
    [back]: "previous",
    [forward]: "next",
  };
  return steps[key];
};

/**
 * Move focus to another enabled trigger of the same accordion, wrapping at
 * the ends. Zag 1's accordion did this; at Zag 2.0.0-next.4 the machine has
 * no key handling, so the trigger does it here. Triggers of a nested
 * accordion are skipped.
 *
 * @param event - The key event on a trigger.
 * @param horizontal - Whether the triggers run in a row.
 * @param rtl - Whether the text runs right to left.
 */
export const moveFocus = (
  event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  horizontal: boolean,
  rtl: boolean,
): void => {
  const step = stepFor(event.key, horizontal, rtl);
  const root = event.currentTarget.closest(ROOT_SELECTOR);
  if (step === undefined || root === null) {
    return;
  }
  const triggers = [
    ...root.querySelectorAll<HTMLButtonElement>(TRIGGER_SELECTOR),
  ].filter(
    (trigger) => !trigger.disabled && trigger.closest(ROOT_SELECTOR) === root,
  );
  const index = triggers.indexOf(event.currentTarget);
  const targets: Record<Step, number> = {
    first: 0,
    last: triggers.length - 1,
    next: (index + 1) % triggers.length,
    previous: (index - 1 + triggers.length) % triggers.length,
  };
  event.preventDefault();
  triggers[targets[step]]?.focus();
};

import type { JSX } from "@solidjs/web";

import { connect, machine } from "@zag-js/toggle";

import { createZag } from "../../src/index.js";

interface ToggleProps {
  children?: JSX.Element;
  /** The starting pressed state, when the toggle owns it. */
  defaultPressed?: boolean | undefined;
  disabled?: boolean | undefined;
  onPressedChange?: ((pressed: boolean) => void) | undefined;
  /** The pressed state, when the parent controls it. */
  pressed?: boolean | undefined;
}

/**
 * The reference caller: a component built on the adapter follows this shape.
 * It maps its own props to the machine's props, calls `createZag`, and spreads
 * the prop getters onto its elements. It holds no state of its own.
 *
 * @param props - The component's props.
 * @returns The toggle button.
 */
const Toggle = (props: ToggleProps): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    defaultPressed: props.defaultPressed,
    disabled: props.disabled,
    onPressedChange: props.onPressedChange,
    pressed: props.pressed,
  }));

  return <button {...api.getRootProps()}>{props.children}</button>;
};

export { Toggle };
export type { ToggleProps };

import type { JSX } from "@solidjs/web";

import { connect, machine } from "@zag-js/number-input";

import { createZag } from "../../src/index.js";

interface NumberInputProps {
  /** The starting value, when the input owns it. */
  defaultValue?: number | null | undefined;
  label: JSX.Element;
  max?: number | undefined;
  min?: number | undefined;
  /** A parent may pass an action; its promise is not the field's to wait on. */
  onValueChange?: ((value: number | null) => unknown) | undefined;
  /** The value, when the parent controls it. `null` is empty. */
  value?: number | null | undefined;
}

/**
 * A text field for numbers, stepped by typing, the arrow keys and the two
 * buttons. It is the field whose controlled typing drops characters when the
 * adapter does not flush after a callback.
 *
 * @param props - The field's props.
 * @returns The field.
 */
const NumberInput = (props: NumberInputProps): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    defaultValue: props.defaultValue,
    // Keep the raw digits while typing: grouping separators move the caret.
    formatOptions: { useGrouping: false },
    max: props.max,
    min: props.min,
    onValueChange: (details: { value: number | null }): void => {
      props.onValueChange?.(details.value);
    },
    value: props.value,
  }));

  return (
    <div {...api.getRootProps()}>
      <label {...api.getLabelProps()}>{props.label}</label>
      <div {...api.getControlProps()}>
        <button {...api.getDecrementTriggerProps()}>-</button>
        <input {...api.getInputProps()} />
        <button {...api.getIncrementTriggerProps()}>+</button>
      </div>
    </div>
  );
};

export { NumberInput };
export type { NumberInputProps };

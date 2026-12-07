import type { JSX } from "@solidjs/web";

import { connect, machine } from "@zag-js/slider";
import { Repeat } from "solid-js";

import { createZag } from "../../src/index.js";

interface SliderProps {
  /** The starting thumb values, one per thumb, when the slider owns them. */
  defaultValue?: number[] | undefined;
  disabled?: boolean | undefined;
  label: JSX.Element;
  max?: number | undefined;
  min?: number | undefined;
  onValueChange?: ((value: number[]) => void) | undefined;
  step?: number | undefined;
  /** The thumb values, when the parent controls them. */
  value?: number[] | undefined;
}

/**
 * A slider with one thumb per value: pass two values for a range. Its props
 * change while the machine runs (`disabled`, `max`), which is where a rebuilt
 * machine would lose the user's value.
 *
 * @param props - The slider's props.
 * @returns The slider.
 */
const Slider = (props: SliderProps): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    defaultValue: props.defaultValue,
    disabled: props.disabled,
    max: props.max,
    min: props.min,
    onValueChange: (details: { value: number[] }): void => {
      props.onValueChange?.(details.value);
    },
    step: props.step,
    value: props.value,
  }));

  return (
    <div {...api.getRootProps()}>
      <label {...api.getLabelProps()}>{props.label}</label>
      <output {...api.getValueTextProps()}>{api.value.join(" to ")}</output>
      <div {...api.getControlProps()}>
        <div {...api.getTrackProps()}>
          <div {...api.getRangeProps()} />
        </div>
        {/* The API is a store, so this re-runs only when a thumb is added. */}
        <Repeat count={api.value.length}>
          {(index) => (
            <div {...api.getThumbProps({ index })}>
              <input {...api.getHiddenInputProps({ index })} />
            </div>
          )}
        </Repeat>
      </div>
    </div>
  );
};

export { Slider };
export type { SliderProps };

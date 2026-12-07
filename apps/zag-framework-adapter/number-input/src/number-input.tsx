/**
 * A number input, as parts. Parsing, formatting, clamping, stepping from the
 * keyboard, the buttons and the scrubber are `@zag-js/number-input`, so this
 * file is the machine behind `createZag`, a context that hands it to the
 * parts, and the markup. The parts and their classes follow nov-14's
 * `ui-number-input`, which ran the same machine through Ark UI.
 */
import type { InputProps } from "@ryangreenup/zag-framework-adapter-input";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, Props } from "@zag-js/number-input";

import MinusIcon from "@lucide/solid/icons/minus";
import PlusIcon from "@lucide/solid/icons/plus";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { Input } from "@ryangreenup/zag-framework-adapter-input";
import {
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine } from "@zag-js/number-input";
import { cn } from "cn";
import { createContext, omit, useContext } from "solid-js";

/** The machine's props, the shared control size, and the parts. */
interface NumberInputProps extends Partial<Omit<Props, "id">> {
  children?: JSX.Element;
  class?: string | undefined;
  id?: string | undefined;
  /** The height of the input and its buttons. Defaults to `md`. */
  size?: InputProps["size"];
}

const NumberInputContext = createContext<Api>();

/**
 * The running number input the calling part belongs to. Use it to build a
 * part of your own from `getControlProps()`, `getInputProps()` and the rest.
 *
 * @returns The machine's API. Throws outside a `NumberInput`.
 */
const useNumberInput = (): Api => useContext(NumberInputContext);

const STEPPER_CLASS = [
  "relative",
  "h-8 in-data-[size=lg]:h-9 in-data-[size=sm]:h-7",
  "flex shrink-0",
  "text-foreground",
  "rounded-none",
  "cursor-pointer",
  "pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11",
];

/**
 * The root of a number input. It holds the value and the size, and submits
 * the number under `name` through a hidden input.
 *
 * @param props - The machine's props, `size`, `class` and the parts.
 * @returns The root.
 */
const NumberInput = (props: NumberInputProps): JSX.Element => {
  const machineProps = omit(props, "children", "class", "size");
  const api = createZag(machine, connect, () => machineProps);
  return (
    <NumberInputContext value={api}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "number-field" },
          api.getRootProps(),
        )}
        class={cn(
          "group/number-field",
          "flex w-full flex-col items-start gap-2",
          "has-data-[slot=number-field-increment]:has-data-[slot=number-field-decrement]:**:data-[slot=number-field-input]:text-center",
          props.class,
        )}
        data-size={props.size ?? "md"}
      >
        {props.children}
        <input {...api.getHiddenInputProps()} />
      </div>
    </NumberInputContext>
  );
};

/**
 * Groups the input with its stepper buttons in one bordered box.
 *
 * @param props - Div props; `class` is added to the group's own.
 * @returns The group.
 */
const NumberInputGroup = (props: ComponentProps<"div">): JSX.Element => {
  const api = useNumberInput();
  const rest = omit(props, "class");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "number-field-group" },
        rest,
        api.getControlProps(),
      )}
      class={cn(
        "relative",
        "w-full",
        "flex justify-between",
        "bg-transparent dark:bg-input/30",
        "text-base",
        "rounded-lg border border-input shadow-xs/5 ring-ring/32",
        "transition-shadow",
        "focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/32",
        "data-disabled:pointer-events-none data-disabled:opacity-64",
        "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/24",
        "motion-reduce:transition-none!",
        props.class,
      )}
    >
      {/* Apart from the spread: mergePartProps never carries children. */}
      {props.children}
    </div>
  );
};

/**
 * Lowers the value by one step, within the bounds.
 *
 * @param props - Button props; `class` is added to the button's own.
 * @returns The button.
 */
const NumberInputDecrement = (props: ComponentProps<"button">): JSX.Element => {
  const api = useNumberInput();
  const rest = omit(props, "class", "children");
  return (
    <Button
      {...mergePartProps<ComponentProps<"button">>(
        { "data-slot": "number-field-decrement" },
        rest,
        api.getDecrementTriggerProps(),
      )}
      // After the spread: the machine labels the button as well, and the
      // caller's name, or this one, is the one to keep.
      aria-label={props["aria-label"] ?? "Decrement"}
      class={cn(
        STEPPER_CLASS,
        "rounded-s-[calc(var(--radius-lg)+1px)]",
        props.class,
      )}
      variant="ghost"
    >
      {props.children ?? <MinusIcon aria-hidden="true" />}
    </Button>
  );
};

/**
 * Raises the value by one step, within the bounds.
 *
 * @param props - Button props; `class` is added to the button's own.
 * @returns The button.
 */
const NumberInputIncrement = (props: ComponentProps<"button">): JSX.Element => {
  const api = useNumberInput();
  const rest = omit(props, "class", "children");
  return (
    <Button
      {...mergePartProps<ComponentProps<"button">>(
        { "data-slot": "number-field-increment" },
        rest,
        api.getIncrementTriggerProps(),
      )}
      // After the spread, as on the decrement button.
      aria-label={props["aria-label"] ?? "Increment"}
      class={cn(
        STEPPER_CLASS,
        "rounded-e-[calc(var(--radius-lg)+1px)]",
        props.class,
      )}
      variant="ghost"
    >
      {props.children ?? <PlusIcon aria-hidden="true" />}
    </Button>
  );
};

/**
 * The text field itself: the design system's `Input`, wired to the machine
 * for typing, the arrow keys and the mouse wheel.
 *
 * @param props - Input props; `class` is added to the input's own.
 * @returns The input.
 */
const NumberInputInput = (props: Omit<InputProps, "size">): JSX.Element => {
  const api = useNumberInput();
  const rest = omit(props, "class");
  return (
    <Input
      {...mergePartProps<Omit<ComponentProps<"input">, "size">>(
        { "data-slot": "number-field-input" },
        rest,
        api.getInputProps(),
      )}
      class={cn(
        "grow",
        "h-8 in-data-[size=lg]:h-9 in-data-[size=sm]:h-7",
        "tabular-nums",
        "border-0 shadow-none ring-0",
        "focus-visible:ring-0 aria-invalid:ring-0 data-invalid:ring-0",
        "dark:bg-transparent",
        props.class,
      )}
    />
  );
};

/**
 * The label, which is also a drag target: dragging it sideways steps the
 * value.
 *
 * @param props - Label props; `class` is added to the label's own.
 * @returns The label.
 */
const NumberInputScrubber = (props: ComponentProps<"label">): JSX.Element => {
  const api = useNumberInput();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "number-field-scrubber" },
        api.getScrubberProps(),
      )}
      class="flex cursor-ew-resize"
    >
      <label
        {...mergePartProps<ComponentProps<"label">>(
          { "data-slot": "number-field-label" },
          rest,
          api.getLabelProps(),
        )}
        class={cn(
          "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-disabled/number-field:pointer-events-none group-data-disabled/number-field:opacity-50",
          props.class,
        )}
      >
        {props.children}
      </label>
    </div>
  );
};

export {
  NumberInput,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputScrubber,
  useNumberInput,
};
export type { NumberInputProps };

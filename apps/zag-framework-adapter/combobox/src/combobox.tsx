/**
 * The combobox control: its label, the input with its trigger and clear
 * button, and the bare parts to build a control of your own. The parts and
 * their classes follow nov-14's `ui-combobox`, which ran the same machine
 * through Ark UI.
 */
import type {
  RenderOrChildren,
  RenderProp,
} from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";

import ChevronsUpDownIcon from "@lucide/solid/icons/chevrons-up-down";
import XIcon from "@lucide/solid/icons/x";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@ryangreenup/zag-framework-adapter-input-group";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { Show, omit } from "solid-js";

import { useComboboxRoot } from "./combobox-root.jsx";

/**
 * Names the input and its options.
 *
 * @param props - Label props; `class` is added to the label's own.
 * @returns The label.
 */
const ComboboxLabel = (props: ComponentProps<"label">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <label
      {...mergePartProps<ComponentProps<"label">>(
        { "data-slot": "combobox-label" },
        rest,
        api.getLabelProps(),
      )}
      class={cn("font-medium text-sm", props.class)}
    >
      {props.children}
    </label>
  );
};

/**
 * The box the popup is placed against and sized to.
 *
 * @param props - Div props; `class` is added to the control's own.
 * @returns The control.
 */
const ComboboxControl = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "combobox-control" },
        rest,
        api.getControlProps(),
      )}
      class={cn(
        "group/combobox-control",
        "relative flex flex-wrap items-center gap-1",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

/** What a `render` function receives: a button's props, less its children. */
type ComboboxButtonPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * Button props, and `render`: another element, such as a `Button`, to draw in
 * place of the part's own `<button>`. Spread the props it is given onto that
 * element, which supplies its own children: a part takes `render` or
 * children, never both.
 */
type ComboboxButtonProps = Omit<ComponentProps<"button">, "children"> &
  RenderOrChildren<ComboboxButtonPartProps>;

/**
 * A button wired to the machine, or the element `render` draws in its place.
 *
 * @param props - Button props, `render`, the part's slot, its classes and its
 *   machine props.
 * @returns The button.
 */
const ButtonPart = (
  // Looser than `ComboboxButtonProps`: a part may pass its own content, such
  // as the trigger's chevron, beside a caller's `render`, which then wins.
  props: ComboboxButtonPartProps & {
    children?: JSX.Element;
    machineProps: () => ComboboxButtonPartProps;
    render?: RenderProp<ComboboxButtonPartProps> | undefined;
    partClass?: string | undefined;
    slot: string;
  },
): JSX.Element => {
  const rest = omit(
    props,
    "render",
    "machineProps",
    "slot",
    "partClass",
    "class",
    "children",
  );
  const merged = (): ComboboxButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      // The machine sets no class, so the joined one survives the merge.
      { class: cn(props.partClass, props.class), "data-slot": props.slot },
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
 * Opens and closes the list. Its own button ends with a chevron; a `render`
 * element supplies its own content.
 *
 * @param props - Button props, and `render`. The machine labels it "Toggle
 *   suggestions".
 * @returns The trigger.
 */
const ComboboxTrigger = (props: ComboboxButtonProps): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "children");
  return (
    <ButtonPart
      {...rest}
      machineProps={() => api.getTriggerProps()}
      partClass="[&_svg:not([class*='size-'])]:size-4"
      slot="combobox-trigger"
    >
      {props.children}
      <ChevronsUpDownIcon
        aria-hidden="true"
        class="text-muted-foreground size-4 pointer-events-none"
      />
    </ButtonPart>
  );
};

/**
 * Clears the selection and the text. The machine hides it while nothing is
 * selected.
 *
 * @param props - Button props, and `render`. The machine labels it "Clear
 *   value".
 * @returns The button.
 */
const ComboboxClear = (props: ComboboxButtonProps): JSX.Element => {
  const { api } = useComboboxRoot();
  return (
    <ButtonPart
      {...props}
      machineProps={() => api.getClearTriggerProps()}
      slot="combobox-clear"
    />
  );
};

interface ComboboxInputProps extends ComponentProps<typeof InputGroupInput> {
  /**
   * Show the clear button once there is text.
   *
   * @default false
   */
  showClear?: boolean | undefined;
  /**
   * Show the trigger button.
   *
   * @default true
   */
  showTrigger?: boolean | undefined;
}

/**
 * The control, the styled input, the clear button and the trigger, in one.
 * Children go at the start of the input group, as an addon would.
 *
 * @param props - Input props, `size`, `showClear` and `showTrigger`; `class`
 *   goes on the input group.
 * @returns The control.
 */
const ComboboxInput = (props: ComboboxInputProps): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(
    props,
    "size",
    "showTrigger",
    "showClear",
    "class",
    "children",
    "disabled",
  );
  // The field fills the control: the machine places and sizes the popup
  // against the control, so the two keep the same width.
  return (
    <ComboboxControl data-size={props.size ?? "md"}>
      <InputGroup
        class={cn("cn-combobox-input", props.class)}
        size={props.size ?? "md"}
      >
        {props.children}
        <InputGroupInput
          {...mergePartProps<ComponentProps<typeof InputGroupInput>>(
            { "data-slot": "combobox-input" },
            rest,
            api.getInputProps(),
          )}
          // After the spread: the machine sets `disabled` from the root, and a
          // disabled input stays disabled whichever of the two says so.
          disabled={props.disabled === true || api.disabled}
          size={props.size ?? "md"}
        />
        <InputGroupAddon align="inline-end">
          <Show when={props.showTrigger ?? true}>
            <ComboboxTrigger
              render={(trigger) => (
                <InputGroupButton
                  {...trigger()}
                  class={cn(
                    trigger().class,
                    "group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent",
                  )}
                  size="icon-xs"
                  variant="ghost"
                >
                  <ChevronsUpDownIcon
                    aria-hidden="true"
                    class="text-muted-foreground size-4 pointer-events-none"
                  />
                </InputGroupButton>
              )}
            />
          </Show>
          <Show when={(props.showClear ?? false) && api.inputValue.length > 0}>
            <ComboboxClear
              render={(clear) => (
                <InputGroupButton
                  {...clear()}
                  // After the spread: "Clear" is shorter than the machine's.
                  aria-label="Clear"
                  size="icon-xs"
                  variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                </InputGroupButton>
              )}
            />
          </Show>
        </InputGroupAddon>
      </InputGroup>
    </ComboboxControl>
  );
};

/**
 * The bare input, for a control of your own such as `ComboboxChips`.
 *
 * @param props - Input props.
 * @returns The input.
 */
const ComboboxFieldInput = (props: ComponentProps<"input">): JSX.Element => {
  const { api } = useComboboxRoot();
  return (
    <input
      {...mergePartProps<ComponentProps<"input">>(
        { "data-slot": "combobox-field-input" },
        props,
        api.getInputProps(),
      )}
    />
  );
};

export {
  ComboboxClear,
  ComboboxControl,
  ComboboxFieldInput,
  ComboboxInput,
  ComboboxLabel,
  ComboboxTrigger,
};
export type {
  ComboboxButtonPartProps,
  ComboboxButtonProps,
  ComboboxInputProps,
};

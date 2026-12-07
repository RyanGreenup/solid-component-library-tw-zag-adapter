/**
 * A checkbox, as parts. Checked, unchecked and indeterminate state, the
 * native input that a form submits, form reset and fieldset disabling are
 * `@zag-js/checkbox`, so this file is the machine behind `createZag`, a
 * context that hands it to the parts, and the markup. The parts and their
 * classes follow nov-14's `ui-checkbox`, which ran the same machine through
 * Ark UI.
 *
 * Zag has no checkbox group machine; Ark builds its group in plain Solid, and
 * so does this file: `CheckboxGroup` holds a list of values, and each
 * `Checkbox` inside it reads and writes its own entry.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, CheckedChangeDetails, Props } from "@zag-js/checkbox";
import type { Accessor } from "solid-js";

import CheckIcon from "@lucide/solid/icons/check";
import MinusIcon from "@lucide/solid/icons/minus";
import {
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine, props as machineKeys } from "@zag-js/checkbox";
import { cn } from "cn";
import { createContext, omit, useContext } from "solid-js";
import { tv } from "tailwind-variants";

import { useOptionalCheckboxGroup } from "./checkbox-group.jsx";

const checkboxVariants = tv({
  base: "border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary aria-invalid:aria-checked:border-primary aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 flex size-4 items-center justify-center rounded-sm border transition-colors group-has-disabled/field:opacity-50 focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary peer relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-destructive data-focus-visible:border-ring data-focus-visible:ring-3 data-focus-visible:ring-ring/50",
});
const checkboxClassName = checkboxVariants();

/** The machine's props, with `id` free for the native input. */
type UseCheckboxProps = Partial<Omit<Props, "id">>;

/** What every way of drawing a checkbox takes, besides the machine. */
interface CheckboxFrameProps {
  /** Names the native input, as `aria-describedby` on it. */
  "aria-describedby"?: string | undefined;
  /** Names the native input when no label does. */
  "aria-label"?: string | undefined;
  /** Names the native input by other elements' ids. */
  "aria-labelledby"?: string | undefined;
  /**
   * Rendered after the box, inside the checkbox's context: put a
   * `CheckboxLabel` here.
   */
  children?: JSX.Element;
  class?: string | undefined;
  /** The native input's tab index. */
  tabindex?: ComponentProps<"input">["tabindex"];
}

/** The machine's props, `id` for the native input, and the frame's own. */
interface CheckboxOwnProps extends UseCheckboxProps, CheckboxFrameProps {
  /**
   * The native input's id, so that `<label for={id}>` elsewhere names and
   * toggles it.
   */
  id?: string | undefined;
}

/** A checkbox's props: the machine's, the frame's, and the root label's. */
type CheckboxProps = CheckboxOwnProps &
  Omit<ComponentProps<"label">, keyof CheckboxOwnProps>;

/** `CheckboxRootProvider`'s props: a running checkbox from `useCheckbox`. */
type CheckboxRootProviderProps = CheckboxFrameProps &
  Omit<ComponentProps<"label">, keyof CheckboxFrameProps | "id"> & {
    /** The checkbox `useCheckbox` returned. */
    value: Api;
  };

const FRAME_KEYS = [
  "aria-describedby",
  "aria-label",
  "aria-labelledby",
  "children",
  "class",
  "tabindex",
] as const;

const CheckboxApiContext = createContext<Api>();

/**
 * The running checkbox the calling part belongs to. Use it to build a part
 * of your own from `getControlProps()`, `getIndicatorProps()` and the rest.
 *
 * @returns The machine's API. Throws outside a checkbox.
 */
const useCheckboxContext = (): Api => useContext(CheckboxApiContext);

/**
 * Hands the running checkbox to a function child, for markup that depends on
 * its state.
 *
 * @param props - `children`, called with the machine's API.
 * @returns What `children` returns.
 */
const CheckboxContext = (props: {
  children: (api: Api) => JSX.Element;
}): JSX.Element => {
  const api = useCheckboxContext();
  return <>{props.children(api)}</>;
};

/**
 * Run a checkbox machine without drawing it, for `CheckboxRootProvider`.
 *
 * @param props - The machine's props, or an accessor of them.
 * @returns The machine's API, as a read-only store.
 */
const useCheckbox = (
  props?: Accessor<UseCheckboxProps> | UseCheckboxProps,
): Api =>
  createZag(machine, connect, () =>
    typeof props === "function" ? props() : (props ?? {}),
  );

/**
 * One indicator. By default it shows while the box is checked; with
 * `indeterminate`, while it is indeterminate.
 *
 * @param props - Div props, and `indeterminate`.
 * @returns The indicator.
 */
const CheckboxIndicator = (
  props: ComponentProps<"div"> & { indeterminate?: boolean | undefined },
): JSX.Element => {
  const api = useCheckboxContext();
  const rest = omit(props, "class", "children", "indeterminate");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "checkbox-indicator" },
        rest,
        api.getIndicatorProps(),
      )}
      class={cn(
        "[&>svg]:size-3.5 grid place-content-center text-current transition-none",
        props.class,
      )}
      // After the spread: the machine shows one indicator for both states.
      hidden={props.indeterminate === true ? !api.indeterminate : !api.checked}
    >
      {props.children}
    </div>
  );
};

/**
 * Drop the machine's `aria-labelledby` from the native input. It points at
 * the label part by id, but `CheckboxLabel` is a native `<label for>`, which
 * names the input on its own; without one the reference would dangle.
 *
 * @param inputProps - The machine's hidden input props.
 * @returns The same props without `aria-labelledby`.
 */
const withoutLabelledBy = (
  inputProps: ComponentProps<"input">,
): ComponentProps<"input"> => omit(inputProps, "aria-labelledby");

/**
 * The box, its indicators and the native input, for the checkbox in context.
 *
 * @param props - The frame's props and the root label's.
 * @returns The checkbox.
 */
const CheckboxFrame = (
  props: CheckboxFrameProps &
    Omit<ComponentProps<"label">, keyof CheckboxFrameProps>,
): JSX.Element => {
  const api = useCheckboxContext();
  const rest = omit(props, ...FRAME_KEYS);
  return (
    <>
      <label
        {...mergePartProps<ComponentProps<"label">>(
          { "data-slot": "checkbox" },
          rest,
          api.getRootProps(),
        )}
        class={cn(checkboxClassName, props.class)}
        // Ark marked a checked root with `data-checked`, which the classes
        // read; Zag only sets `data-state`.
        data-checked={api.checked ? "" : undefined}
      >
        <div
          {...mergePartProps<ComponentProps<"div">>(
            { "data-slot": "checkbox-control" },
            api.getControlProps(),
          )}
        >
          <CheckboxIndicator>
            <CheckIcon aria-hidden="true" />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <MinusIcon aria-hidden="true" />
          </CheckboxIndicator>
        </div>
        <input
          {...withoutLabelledBy(api.getHiddenInputProps())}
          aria-describedby={props["aria-describedby"]}
          aria-label={props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          tabindex={props.tabindex}
        />
      </label>
      {props.children}
    </>
  );
};

/**
 * The checkbox's visible name: a native label for its input, so clicking it
 * toggles the box. Put it among the `Checkbox`'s children.
 *
 * @param props - Label props; `class` is added to the label's own.
 * @returns The label.
 */
const CheckboxLabel = (props: ComponentProps<"label">): JSX.Element => {
  const api = useCheckboxContext();
  const rest = omit(props, "class", "children");
  const inputId = (): string | undefined => {
    const input: ComponentProps<"input"> = api.getHiddenInputProps();
    return typeof input.id === "string" ? input.id : undefined;
  };
  return (
    <label
      {...mergePartProps<ComponentProps<"label">>(
        { "data-slot": "checkbox-label" },
        rest,
        api.getLabelProps(),
      )}
      class={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
        props.class,
      )}
      for={inputId()}
    >
      {props.children}
    </label>
  );
};

/**
 * A checkbox: the box, its check and dash indicators, and a native input
 * that submits `value` under `name` while checked. Inside a `CheckboxGroup`
 * its checked state is its `value`'s place in the group.
 *
 * @param props - The machine's props, `id` for the native input, the root
 *   label's props, and children rendered after the box.
 * @returns The checkbox.
 */
const Checkbox = (props: CheckboxProps): JSX.Element => {
  const group = useOptionalCheckboxGroup();
  const forMachine = omit(props, "id", ...FRAME_KEYS);
  const machineProps = (): UseCheckboxProps => {
    const own: UseCheckboxProps = {
      ...forMachine,
      ids:
        props.id === undefined
          ? props.ids
          : { hiddenInput: props.id, ...props.ids },
    };
    if (group === undefined) {
      return own;
    }
    const value = props.value ?? "on";
    const checked = group.isChecked(value);
    return {
      ...own,
      checked,
      disabled:
        props.disabled === true || group.disabled || (group.isFull && !checked),
      invalid: props.invalid === true || group.invalid,
      name: props.name ?? group.name,
      onCheckedChange: (details: CheckedChangeDetails) => {
        if (details.checked === true) {
          group.addValue(value);
        } else {
          group.removeValue(value);
        }
        props.onCheckedChange?.(details);
      },
      readOnly: props.readOnly === true || group.readOnly,
    };
  };
  const api = useCheckbox(machineProps);
  const rest = omit(props, ...machineKeys);
  return (
    <CheckboxApiContext value={api}>
      <CheckboxFrame {...rest} />
    </CheckboxApiContext>
  );
};

/**
 * Draw a checkbox the caller already runs, from `useCheckbox`.
 *
 * @param props - The frame's props and `value`, the running checkbox.
 * @returns The checkbox.
 */
const CheckboxRootProvider = (
  props: CheckboxRootProviderProps,
): JSX.Element => {
  const rest = omit(props, "value");
  return (
    // oxlint-disable-next-line solid/reactivity -- the checkbox from useCheckbox is one store for the provider's life
    <CheckboxApiContext value={props.value}>
      <CheckboxFrame {...rest} />
    </CheckboxApiContext>
  );
};

export {
  Checkbox,
  CheckboxContext,
  CheckboxIndicator,
  CheckboxLabel,
  CheckboxRootProvider,
  checkboxVariants,
  useCheckbox,
  useCheckboxContext,
};
export type { CheckboxProps, CheckboxRootProviderProps, UseCheckboxProps };

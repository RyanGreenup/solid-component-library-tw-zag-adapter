/**
 * A group of checkboxes sharing one list of values. Zag has no group
 * machine: Ark builds its checkbox group in plain Solid, and so does this
 * file. The group holds the list; each `Checkbox` inside it reads and writes
 * its own entry through `CheckboxGroupContext`.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { createContext, createSignal, omit, useContext } from "solid-js";

const checkboxGroupClassName = "flex flex-col gap-2";

/** What a checkbox group hands to the checkboxes inside it. */
interface CheckboxGroupApi {
  /** Add a value to the selection. */
  addValue: (value: string) => void;
  /** Whether every checkbox in the group is disabled. */
  readonly disabled: boolean;
  /** Whether every checkbox in the group is invalid. */
  readonly invalid: boolean;
  /** Whether `value` is selected. */
  isChecked: (value: string) => boolean;
  /** Whether no more values may be added. */
  readonly isFull: boolean;
  /** The name each checkbox submits its value under. */
  readonly name: string | undefined;
  /** Whether every checkbox in the group is read only. */
  readonly readOnly: boolean;
  /** Remove a value from the selection. */
  removeValue: (value: string) => void;
  /** Replace the selection. */
  setValue: (value: readonly string[]) => void;
  /** Add `value` if it is absent, remove it if present. */
  toggleValue: (value: string) => void;
  /** The selected values, in the order they were added. */
  readonly value: readonly string[];
}

/** A checkbox group's state, controlled or not. */
interface UseCheckboxGroupProps {
  /** The values selected at first, when `value` is not given. */
  defaultValue?: readonly string[] | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  /** At most this many values may be selected. */
  maxSelectedValues?: number | undefined;
  /** The name each checkbox submits its value under. */
  name?: string | undefined;
  /** Called with the new selection. */
  onValueChange?: ((value: string[]) => void) | undefined;
  readOnly?: boolean | undefined;
  /** The selected values, for a controlled group. */
  value?: readonly string[] | undefined;
}

/**
 * Hold a checkbox group's selection. Reads of the result are tracked.
 *
 * @param props - The group's props. Read live: pass the component's props.
 * @returns The group, for `CheckboxGroupProvider`.
 */
const useCheckboxGroup = (props: UseCheckboxGroupProps): CheckboxGroupApi => {
  const [own, setOwn] = createSignal<readonly string[]>(
    () => props.defaultValue ?? [],
  );
  const current = (): readonly string[] => props.value ?? own();
  const commit = (next: readonly string[]): void => {
    setOwn(next);
    props.onValueChange?.([...next]);
  };
  const isFull = (): boolean =>
    props.maxSelectedValues !== undefined &&
    current().length >= props.maxSelectedValues;
  const addValue = (value: string): void => {
    if (!current().includes(value) && !isFull()) {
      commit([...current(), value]);
    }
  };
  const removeValue = (value: string): void => {
    if (current().includes(value)) {
      commit(current().filter((item) => item !== value));
    }
  };
  return {
    addValue,
    get disabled() {
      return props.disabled === true;
    },
    get invalid() {
      return props.invalid === true;
    },
    isChecked: (value) => current().includes(value),
    get isFull() {
      return isFull();
    },
    get name() {
      return props.name;
    },
    get readOnly() {
      return props.readOnly === true;
    },
    removeValue,
    setValue: commit,
    toggleValue: (value) => {
      if (current().includes(value)) {
        removeValue(value);
      } else {
        addValue(value);
      }
    },
    get value() {
      return current();
    },
  };
};

// `false` outside a group: Solid treats an `undefined` default as no default.
const CheckboxGroupContext = createContext<CheckboxGroupApi | false>(false);

/**
 * The checkbox group the calling component is inside, if any.
 *
 * @returns The group, or `undefined` outside one.
 */
const useOptionalCheckboxGroup = (): CheckboxGroupApi | undefined => {
  const group = useContext(CheckboxGroupContext);
  return group === false ? undefined : group;
};

/**
 * The checkbox group the calling component is inside.
 *
 * @returns The group. Throws outside one.
 */
const useCheckboxGroupContext = (): CheckboxGroupApi => {
  const group = useOptionalCheckboxGroup();
  if (group === undefined) {
    throw new Error("useCheckboxGroupContext: no CheckboxGroup above");
  }
  return group;
};

const GROUP_KEYS = [
  "defaultValue",
  "disabled",
  "invalid",
  "maxSelectedValues",
  "name",
  "onValueChange",
  "readOnly",
  "value",
] as const;

/** A checkbox group's props: its state and the root div's. */
type CheckboxGroupProps = UseCheckboxGroupProps &
  Omit<ComponentProps<"div">, keyof UseCheckboxGroupProps>;

/** `CheckboxGroupProvider`'s props: a group from `useCheckboxGroup`. */
type CheckboxGroupProviderProps = Omit<ComponentProps<"div">, "value"> & {
  /** The group `useCheckboxGroup` returned. */
  value: CheckboxGroupApi;
};

/**
 * The group's root div, for a group already in context.
 *
 * @param props - Div props; `class` is added to the group's own.
 * @returns The div.
 */
const CheckboxGroupRoot = (props: ComponentProps<"div">): JSX.Element => {
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "checkbox-group", role: "group" },
        rest,
      )}
      class={cn(checkboxGroupClassName, props.class)}
    >
      {props.children}
    </div>
  );
};

/**
 * The root of a group the caller already holds, from `useCheckboxGroup`.
 *
 * @param props - Div props and `value`, the group.
 * @returns The group.
 */
const CheckboxGroupProvider = (
  props: CheckboxGroupProviderProps,
): JSX.Element => {
  const rest = omit(props, "value");
  return (
    // oxlint-disable-next-line solid/reactivity -- the group from useCheckboxGroup is one object for the provider's life; its fields are tracked getters
    <CheckboxGroupContext value={props.value}>
      <CheckboxGroupRoot {...rest} />
    </CheckboxGroupContext>
  );
};

/**
 * A group of checkboxes sharing one list of values. Each `Checkbox` inside
 * it is checked while its `value` is in the list.
 *
 * @param props - The group's state and div props.
 * @returns The group.
 */
const CheckboxGroup = (props: CheckboxGroupProps): JSX.Element => {
  const rest = omit(props, ...GROUP_KEYS);
  const group = useCheckboxGroup(props);
  return (
    <CheckboxGroupContext value={group}>
      <CheckboxGroupRoot {...rest} />
    </CheckboxGroupContext>
  );
};

export {
  CheckboxGroup,
  CheckboxGroupProvider,
  useCheckboxGroup,
  useCheckboxGroupContext,
  useOptionalCheckboxGroup,
};
export type {
  CheckboxGroupApi,
  CheckboxGroupProps,
  CheckboxGroupProviderProps,
  UseCheckboxGroupProps,
};

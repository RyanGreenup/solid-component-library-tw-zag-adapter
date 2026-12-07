/**
 * The combobox root: the machine behind `createZag`, the presence of its
 * popup, and the context that hands both to the parts. Filtering the text,
 * moving the highlight with the arrow keys, selecting, and placing the list
 * under the control are `@zag-js/combobox`. The API follows Ark UI's
 * combobox, which nov-14's `ui-combobox` wrapped.
 */
import type { Presence } from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";
import type {
  Api,
  CollectionItem,
  CollectionOptions,
  Props,
} from "@zag-js/combobox";
import type { Accessor } from "solid-js";

import {
  createPresence,
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import {
  collection,
  connect,
  machine,
  props as machinePropNames,
} from "@zag-js/combobox";
import { createContext, omit, useContext } from "solid-js";

/** A collection of options, as `createListCollection` builds it. */
type ListCollection<T extends CollectionItem = CollectionItem> = ReturnType<
  typeof collection<T>
>;

/**
 * Build the collection a combobox chooses from. It is Zag's `collection`,
 * under the name Ark UI gave it.
 *
 * @param options - The items, and how to read each one's text and value.
 * @returns The collection.
 */
const createListCollection = <T extends CollectionItem>(
  options: CollectionOptions<T>,
): ListCollection<T> => collection(options);

/** What `useCombobox` takes: the machine's props, with `id` optional. */
interface UseComboboxProps<
  T extends CollectionItem = CollectionItem,
> extends Partial<Omit<Props<T>, "id">> {
  id?: string | undefined;
}

/** A running combobox: its API, read through an accessor as in Ark UI. */
type UseComboboxReturn = Accessor<Api>;

/** What the parts read: the API, and the presence of the popup. */
interface ComboboxRootValue {
  readonly api: Api;
  readonly presence: Presence;
}

const RootContext = createContext<ComboboxRootValue>();

/**
 * The combobox the calling part belongs to, with its presence. For the parts
 * in this package; callers use `useComboboxContext`.
 *
 * @returns The nearest combobox. Throws outside a `Combobox`.
 */
const useComboboxRoot = (): ComboboxRootValue => useContext(RootContext);

/**
 * The running combobox the calling component is inside.
 *
 * @returns An accessor of the machine's API. Throws outside a `Combobox`.
 */
const useComboboxContext = (): UseComboboxReturn => {
  const root = useComboboxRoot();
  return () => root.api;
};

/**
 * Hands the running combobox to a render function, as Ark UI's
 * `Combobox.Context` does.
 *
 * @param props - The render function.
 * @returns What it renders.
 */
const ComboboxContext = (props: {
  children: (api: UseComboboxReturn) => JSX.Element;
}): JSX.Element => {
  const api = useComboboxContext();
  return <>{props.children(api)}</>;
};

/**
 * Copy the machine's props out of `source`, leaving out the undefined ones so
 * that they do not replace a default. Each key is read on its own, so a
 * tracked caller follows every prop and never reads `children`.
 *
 * @param source - The caller's props.
 * @returns The machine's props.
 */
const pickMachineProps = <T extends CollectionItem>(
  source: UseComboboxProps<T>,
): UseComboboxProps<T> => {
  const picked: Record<string, unknown> = {};
  for (const key of machinePropNames) {
    const value: unknown = source[key];
    if (value !== undefined) {
      picked[key] = value;
    }
  }
  return picked;
};

/**
 * Run a combobox machine. Hand the result to `ComboboxRootProvider` to render
 * it, and keep it to drive the combobox from outside.
 *
 * @param props - The machine's props, or an accessor of them.
 * @returns An accessor of the machine's API.
 */
const useCombobox = <T extends CollectionItem = CollectionItem>(
  props: UseComboboxProps<T> | Accessor<UseComboboxProps<T>> = {},
): UseComboboxReturn => {
  const read = typeof props === "function" ? props : (): typeof props => props;
  const api = createZag(machine, connect, () => pickMachineProps(read()));
  return () => api;
};

/** How long the popup stays in the DOM. */
interface ComboboxPresenceProps {
  /**
   * Do not mount the popup until it first opens.
   *
   * @default true
   */
  lazyMount?: boolean | undefined;
  /**
   * Unmount the popup once it has closed and its exit animation has ended.
   *
   * @default true
   */
  unmountOnExit?: boolean | undefined;
}

interface ComboboxRootProviderProps
  extends ComboboxPresenceProps, ComponentProps<"div"> {
  /** The combobox `useCombobox` returned. */
  value: UseComboboxReturn;
}

/**
 * The root of a combobox made with `useCombobox`.
 *
 * @param props - The running combobox, the presence options and div props.
 * @returns The root.
 */
const ComboboxRootProvider = (
  props: ComboboxRootProviderProps,
): JSX.Element => {
  const rest = omit(props, "value", "lazyMount", "unmountOnExit", "children");
  // The popup is in the DOM only while it shows or animates out.
  const presence = createPresence(() => ({
    lazyMount: props.lazyMount ?? true,
    present: props.value().open,
    unmountOnExit: props.unmountOnExit ?? true,
  }));
  const root: ComboboxRootValue = {
    get api() {
      return props.value();
    },
    presence,
  };
  return (
    <RootContext value={root}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "combobox" },
          rest,
          root.api.getRootProps(),
        )}
      >
        {props.children}
      </div>
    </RootContext>
  );
};

interface ComboboxProps<T extends CollectionItem = CollectionItem>
  extends
    UseComboboxProps<T>,
    ComboboxPresenceProps,
    Omit<ComponentProps<"div">, keyof UseComboboxProps> {}

/**
 * The root of a combobox. Put a `ComboboxLabel`, a `ComboboxInput` and a
 * `ComboboxContent` inside. The list opens on a click in the input unless
 * `openOnClick` is false.
 *
 * @param props - The machine's props, the presence options and div props.
 * @returns The root.
 */
const Combobox = <T extends CollectionItem = CollectionItem>(
  props: ComboboxProps<T>,
): JSX.Element => {
  const api = useCombobox<T>(() => ({
    openOnClick: true,
    ...pickMachineProps<T>(props),
  }));
  const rest = omit(props, ...machinePropNames);
  return <ComboboxRootProvider {...rest} value={api} />;
};

export {
  Combobox,
  ComboboxContext,
  ComboboxRootProvider,
  createListCollection,
  useCombobox,
  useComboboxContext,
  useComboboxRoot,
};
export type {
  ComboboxPresenceProps,
  ComboboxProps,
  ComboboxRootProviderProps,
  ComboboxRootValue,
  ListCollection,
  UseComboboxProps,
  UseComboboxReturn,
};

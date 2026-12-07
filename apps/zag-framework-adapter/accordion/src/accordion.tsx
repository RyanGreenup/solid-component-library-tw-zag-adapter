/**
 * An accordion, as parts: a stack (or row) of items, each a trigger over a
 * panel. `@zag-js/accordion` owns which items are open and the keyboard. Each
 * item also runs `@zag-js/collapsible`, as Ark's accordion does, for its
 * panel: that machine measures the panel into `--height` and `--width`, keeps
 * it mounted while it animates closed, and leaves `data-state` off a panel
 * that starts open, so nothing animates on load. The parts and their classes
 * follow nov-14's `ui-accordion`.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, ItemProps, ItemState, Props } from "@zag-js/accordion";
import type { Api as CollapsibleApi } from "@zag-js/collapsible";
import type { Accessor } from "solid-js";

import ChevronDownIcon from "@lucide/solid/icons/chevron-down";
import ChevronUpIcon from "@lucide/solid/icons/chevron-up";
import {
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine, props as machineKeys } from "@zag-js/accordion";
import {
  connect as collapsibleConnect,
  machine as collapsibleMachine,
} from "@zag-js/collapsible";
import { cn } from "cn";
import {
  Show,
  createContext,
  createMemo,
  createUniqueId,
  omit,
  useContext,
} from "solid-js";

import { moveFocus } from "./trigger-keys.js";

/** The root's own props, besides the machine's. */
interface AccordionOwnProps extends Partial<Omit<Props, "id">> {
  children?: JSX.Element;
  class?: string | undefined;
  id?: string | undefined;
  /**
   * Do not mount a panel until it first opens. Defaults to true when vertical
   * and false when horizontal, where closed panels keep their width.
   */
  lazyMount?: boolean | undefined;
  /** Unmount a panel once it has closed. Defaults as `lazyMount` does. */
  unmountOnExit?: boolean | undefined;
}

/** Accordion root options: the machine's, the panel mounting, and div props. */
type AccordionProps = AccordionOwnProps &
  Omit<ComponentProps<"div">, keyof AccordionOwnProps>;

/** One item's props: its value, whether it is disabled, and the div's. */
type AccordionItemProps = ItemProps &
  Omit<ComponentProps<"div">, keyof ItemProps>;

interface AccordionContextValue {
  api: Api;
  dir: Accessor<Props["dir"]>;
  orientation: Accessor<NonNullable<Props["orientation"]>>;
  lazyMount: Accessor<boolean>;
  unmountOnExit: Accessor<boolean>;
}

interface AccordionItemContextValue {
  collapsible: CollapsibleApi;
  item: Accessor<ItemProps>;
}

const AccordionContext = createContext<AccordionContextValue>();
const AccordionItemContext = createContext<AccordionItemContextValue>();

/**
 * Read the accordion's API inside an `Accordion`: `value`, `setValue`,
 * `getItemState` and the rest. A reader of one field re-runs only when that
 * field changes.
 *
 * @returns The machine's API. Throws outside an `Accordion`.
 */
const useAccordion = (): Api => useContext(AccordionContext).api;

/** The state of an `AccordionItem`, one memo for each field. */
interface AccordionItemState {
  /** Whether the item's trigger is disabled. */
  disabled: Accessor<boolean>;
  /** Whether the item is open. */
  expanded: Accessor<boolean>;
  /** Whether the item's trigger has focus. */
  focused: Accessor<boolean>;
}

/**
 * Read the state of the nearest `AccordionItem`. `getItemState` is a new
 * function on every machine update, so a reader of it re-runs on every
 * update, a focus move included. Each field here is a memo: a reader of
 * `expanded` re-runs only when the item opens or closes.
 *
 * @returns The item's state. Throws outside an item.
 */
const useAccordionItemState = (): AccordionItemState => {
  const { api } = useContext(AccordionContext);
  const { item } = useContext(AccordionItemContext);
  const state = (): ItemState => api.getItemState(item());
  const disabled = createMemo(() => state().disabled);
  const expanded = createMemo(() => state().expanded);
  const focused = createMemo(() => state().focused);
  return { disabled, expanded, focused };
};

/**
 * The id the accordion gives an item's panel, which its trigger points at.
 *
 * @param api - The accordion's API.
 * @param item - The item's props.
 * @returns The panel's id.
 */
const panelId = (api: Api, item: ItemProps): string | undefined => {
  const id: unknown = api.getItemContentProps(item)["id"];
  return typeof id === "string" ? id : undefined;
};

const ROOT_KEYS = [
  ...machineKeys,
  "children",
  "class",
  "lazyMount",
  "unmountOnExit",
] as const;

/**
 * Render the accordion root. It is collapsible unless told otherwise: the
 * open item closes on a second click.
 *
 * @param props - The machine's props, panel mounting, and div props.
 * @returns The accordion.
 */
const Accordion = (props: AccordionProps): JSX.Element => {
  const machineProps = omit(
    props,
    "children",
    "class",
    "lazyMount",
    "unmountOnExit",
  );
  const api = createZag(machine, connect, () => ({
    ...machineProps,
    collapsible: props.collapsible ?? true,
    orientation: props.orientation ?? "vertical",
  }));
  const isHorizontal = (): boolean => props.orientation === "horizontal";
  const rest = omit(props, ...ROOT_KEYS);
  return (
    <AccordionContext
      value={{
        api,
        dir: () => props.dir,
        orientation: () => props.orientation ?? "vertical",
        lazyMount: () => props.lazyMount ?? !isHorizontal(),
        unmountOnExit: () => props.unmountOnExit ?? !isHorizontal(),
      }}
    >
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "accordion", id: props.id },
          rest,
          api.getRootProps(),
        )}
        class={cn(
          "group/accordion flex w-full flex-col",
          "data-[orientation=horizontal]:h-80 data-[orientation=horizontal]:max-h-[calc(100vh-8rem)] data-[orientation=horizontal]:flex-row",
          props.class,
        )}
        data-orientation={props.orientation ?? "vertical"}
      >
        {props.children}
      </div>
    </AccordionContext>
  );
};

/**
 * Render one item, and run its panel's collapsible machine.
 *
 * @param props - `value`, `disabled`, and div props.
 * @returns The item.
 */
const AccordionItem = (props: AccordionItemProps): JSX.Element => {
  const context = useContext(AccordionContext);
  const { api } = context;
  const rest = omit(props, "children", "class", "disabled", "value");
  const item = (): ItemProps => ({
    disabled: props.disabled,
    value: props.value,
  });
  const collapsibleId = createUniqueId();
  const collapsible = createZag(collapsibleMachine, collapsibleConnect, () => {
    const state = api.getItemState(item());
    return {
      dir: context.dir(),
      disabled: state.disabled,
      id: collapsibleId,
      // The panel keeps the accordion's id, which its trigger points at.
      ids: { content: panelId(api, item()) },
      open: state.expanded,
    };
  });
  return (
    <AccordionItemContext value={{ collapsible, item }}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "accordion-item" },
          rest,
          api.getItemProps(item()),
        )}
        class={cn(
          "not-last:border-b [overflow-anchor:none]",
          "data-[orientation=horizontal]:flex data-[orientation=horizontal]:border-e data-[orientation=horizontal]:border-b-0",
          props.class,
        )}
      >
        {props.children}
      </div>
    </AccordionItemContext>
  );
};

/**
 * Render the button that opens and closes its item, with a chevron that
 * shows which way it will go. Horizontal triggers read sideways and have no
 * chevron.
 *
 * @param props - Button props; `class` is added to the trigger's own.
 * @returns The trigger.
 */
const AccordionTrigger = (props: ComponentProps<"button">): JSX.Element => {
  const { api, dir, orientation } = useContext(AccordionContext);
  const { item } = useContext(AccordionItemContext);
  const rest = omit(props, "class", "children");
  return (
    <button
      {...mergePartProps<ComponentProps<"button">>(
        {
          "data-slot": "accordion-trigger",
          onKeyDown: (
            event: KeyboardEvent & { currentTarget: HTMLButtonElement },
          ) => {
            moveFocus(event, orientation() === "horizontal", dir() === "rtl");
          },
        },
        rest,
        api.getItemTriggerProps(item()),
      )}
      class={cn(
        "focus-visible:ring-ring/50 focus-visible:border-ring focus-visible:after:border-ring **:data-[slot=accordion-trigger-icon]:text-muted-foreground rounded-lg py-2.5 text-start text-sm font-medium hover:underline focus-visible:ring-3 **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:size-4 group/accordion-trigger relative flex flex-1 items-start justify-between border border-transparent outline-none transition-all disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
        "data-[orientation=vertical]:w-full",
        "data-[orientation=horizontal]:h-full data-[orientation=horizontal]:min-w-10 data-[orientation=horizontal]:[writing-mode:sideways-lr]",
        props.class,
      )}
    >
      {props.children}
      <ChevronDownIcon
        aria-hidden="true"
        class="pointer-events-none ms-auto shrink-0 group-aria-expanded/accordion-trigger:hidden group-data-[orientation=horizontal]/accordion-trigger:hidden"
        data-slot="accordion-trigger-icon"
      />
      <ChevronUpIcon
        aria-hidden="true"
        class="pointer-events-none ms-auto hidden shrink-0 group-aria-expanded/accordion-trigger:inline group-data-[orientation=horizontal]/accordion-trigger:hidden"
        data-slot="accordion-trigger-icon"
      />
    </button>
  );
};

/**
 * The accordion's panel props without the two the collapsible decides:
 * `hidden`, which must wait for the closing animation, and `data-state`,
 * which a panel that starts open must not have.
 *
 * @param api - The accordion's API.
 * @param item - The item's props.
 * @returns The panel props the accordion keeps.
 */
const accordionPanelProps = (api: Api, item: ItemProps): object =>
  Object.fromEntries(
    Object.entries(api.getItemContentProps(item)).filter(
      ([key]) => key !== "data-state" && key !== "hidden",
    ),
  );

/**
 * Render an item's panel. It slides open and closed on `--height` (or
 * `--width` when horizontal), which the item's collapsible measures.
 *
 * @param props - Div props; `class` is added to the inner wrapper.
 * @returns The panel, or nothing while it is unmounted.
 */
const AccordionContent = (props: ComponentProps<"div">): JSX.Element => {
  const context = useContext(AccordionContext);
  const { collapsible, item } = useContext(AccordionItemContext);
  const rest = omit(props, "class", "children");
  // Whether the panel has ever been visible, for `lazyMount`. A memo over its
  // own previous value, so nothing is written during a computation.
  const wasVisible = createMemo<boolean>(
    (previous) => previous === true || collapsible.visible,
  );
  const mounted = (): boolean =>
    collapsible.visible ||
    (wasVisible() ? !context.unmountOnExit() : !context.lazyMount());
  return (
    <Show when={mounted()}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "accordion-content" },
          rest,
          accordionPanelProps(context.api, item()),
          collapsible.getContentProps(),
        )}
        class={cn(
          "overflow-hidden text-sm",
          "data-[state=open]:animate-slide-down data-[state=closed]:animate-slide-up",
          "data-[orientation=horizontal]:data-[state=open]:animate-slide-in data-[orientation=horizontal]:data-[state=closed]:animate-[slideOut_0.2s_ease-out]",
          "motion-reduce:animate-none!",
        )}
      >
        <div
          class={cn(
            "pt-0 pb-2.5",
            "[&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
            "[&_p:not(:last-child)]:mb-4",
            "group-data-[orientation=horizontal]/accordion:flex",
            "group-data-[orientation=horizontal]/accordion:size-full",
            "group-data-[orientation=horizontal]/accordion:items-center",
            "group-data-[orientation=horizontal]/accordion:justify-center",
            "group-data-[orientation=horizontal]/accordion:bg-muted",
            "group-data-[orientation=horizontal]/accordion:p-5",
            "group-data-[orientation=horizontal]/accordion:text-center",
            "group-data-[orientation=horizontal]/accordion:whitespace-nowrap",
            props.class,
          )}
        >
          {props.children}
        </div>
      </div>
    </Show>
  );
};

export {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  useAccordion,
  useAccordionItemState,
};
export type { AccordionItemProps, AccordionItemState, AccordionProps };

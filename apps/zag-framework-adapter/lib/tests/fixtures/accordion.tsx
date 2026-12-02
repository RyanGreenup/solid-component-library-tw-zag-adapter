import type { JSX } from "@solidjs/web";
import type { Api, Props } from "@zag-js/accordion";

import { connect, machine } from "@zag-js/accordion";
import { For } from "solid-js";

import { createZag } from "../../src/index.js";

interface AccordionProps<T> {
  /** Renders the panel body for an item. */
  children: (item: T) => JSX.Element;
  /** The items open at first, when the accordion owns them. */
  defaultValue?: string[] | undefined;
  itemTitle: (item: T) => JSX.Element;
  items: readonly T[];
  itemValue: (item: T) => string;
  /** A parent may pass an action; its promise is not the accordion's to wait on. */
  onValueChange?: ((value: string[]) => unknown) | undefined;
  /** The open items, when the parent controls them. */
  value?: string[] | undefined;
}

type ViewProps<T> = AccordionProps<T> & { api: Api };

/**
 * The markup both variants share. Each variant runs its own machine.
 *
 * @param props - The accordion's props and its API.
 * @returns The accordion.
 */
const AccordionView = <T,>(props: ViewProps<T>): JSX.Element => (
  <div {...props.api.getRootProps()}>
    <For each={props.items}>
      {(item) => {
        // An accessor, not a value: props are read only inside JSX bindings.
        const part = (): { value: string } => ({
          value: props.itemValue(item),
        });
        return (
          <div {...props.api.getItemProps(part())}>
            <h3>
              <button {...props.api.getItemTriggerProps(part())}>
                {props.itemTitle(item)}
                <span {...props.api.getItemIndicatorProps(part())} />
              </button>
            </h3>
            <div {...props.api.getItemContentProps(part())}>
              {props.children(item)}
            </div>
          </div>
        );
      }}
    </For>
  </div>
);

/**
 * The machine's props, from the accordion's.
 *
 * @param props - The accordion's props.
 * @returns The props every variant passes.
 */
const shared = <T,>(props: AccordionProps<T>): Partial<Props> => ({
  defaultValue: props.defaultValue,
  onValueChange: (details): void => {
    props.onValueChange?.(details.value);
  },
  value: props.value,
});

/**
 * At most one item open at a time; the open item can be collapsed.
 *
 * @param props - The accordion's props.
 * @returns The accordion.
 */
const Accordion = <T,>(props: AccordionProps<T>): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    ...shared(props),
    collapsible: true,
  }));
  return <AccordionView {...props} api={api} />;
};

/**
 * Any number of items open at once.
 *
 * @param props - The accordion's props.
 * @returns The accordion.
 */
const MultiAccordion = <T,>(props: AccordionProps<T>): JSX.Element => {
  const api = createZag(machine, connect, () => ({
    ...shared(props),
    multiple: true,
  }));
  return <AccordionView {...props} api={api} />;
};

export { Accordion, MultiAccordion };
export type { AccordionProps };

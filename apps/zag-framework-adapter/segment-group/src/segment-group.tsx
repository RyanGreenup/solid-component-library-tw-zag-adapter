/**
 * A segmented control, as parts: one choice from a row (or column) of
 * segments, with an indicator that slides under the checked one. There is no
 * segment group machine at this Zag version; Ark's `SegmentGroup` runs
 * `@zag-js/radio-group`, and so does this file. Each segment is a label over
 * a visually hidden native radio, so arrow keys move the choice and a form
 * submits it under `name`. The parts and their classes follow nov-14's
 * `ui-segment-group`.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Api, ItemProps, Props } from "@zag-js/radio-group";
import type { Accessor } from "solid-js";

import {
  createZag,
  mergePartProps,
} from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine, props as machineKeys } from "@zag-js/radio-group";
import { cn } from "cn";
import { createContext, omit, useContext } from "solid-js";

/** Selection indicator treatment. */
type SegmentGroupVariant = "default" | "underline";

/** The root's own props, besides the machine's. */
interface SegmentGroupOwnProps extends Partial<Omit<Props, "id">> {
  /** Names the group. */
  "aria-label"?: string | undefined;
  /** Names the group by other elements' ids. */
  "aria-labelledby"?: string | undefined;
  children?: JSX.Element;
  class?: string | undefined;
  id?: string | undefined;
  /** Visual treatment of the selection indicator. @default "default" */
  variant?: SegmentGroupVariant | undefined;
}

/** Segment-group root options with a selection indicator variant. */
type SegmentGroupProps = SegmentGroupOwnProps &
  Omit<ComponentProps<"div">, keyof SegmentGroupOwnProps>;

/** One segment's props: its value, and the label element's. */
type SegmentGroupItemProps = ItemProps &
  Omit<ComponentProps<"label">, keyof ItemProps> & {
    /** Names the segment's radio, for a segment with no visible text. */
    "aria-label"?: string | undefined;
  };

const SegmentGroupContext = createContext<Api>();

/**
 * Read the segmented-choice API inside a `SegmentGroup`.
 *
 * @returns The machine's API. Throws outside a `SegmentGroup`.
 */
const useSegmentGroup = (): Api => useContext(SegmentGroupContext);

const SegmentGroupItemContext = createContext<Accessor<ItemProps>>();

// An empty ARIA reference overrides the machine's reference to a Label part
// that is never drawn, which would otherwise hide the name from `aria-label`.
const NO_LABEL_PART = { "aria-labelledby": "" };

/**
 * Render the animated selection indicator within the group. `SegmentGroup`
 * draws one already.
 *
 * @param props - Div props; `class` is added to the indicator's own.
 * @returns The indicator.
 */
const SegmentGroupIndicator = (props: ComponentProps<"div">): JSX.Element => {
  const api = useSegmentGroup();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "segment-group-indicator" },
        rest,
        api.getIndicatorProps(),
      )}
      class={cn(
        "absolute top-(--top) left-(--left) z-0 h-(--height) w-(--width) rounded-[inherit] bg-input data-disabled:opacity-64",
        "transition-[width,height,left,top] duration-150 ease-out [transition-property:var(--transition-property,width,height,left,top)] group-data-[variant=underline]/segment-group:bg-primary",
        "data-[orientation=horizontal]:group-data-[variant=underline]/segment-group:top-[calc(var(--top)+var(--height)-1px)] data-[orientation=vertical]:group-data-[variant=underline]/segment-group:right-[calc(var(--left)+var(--width)-1px)] data-[orientation=vertical]:group-data-[variant=underline]/segment-group:-translate-x-px data-[orientation=horizontal]:group-data-[variant=underline]/segment-group:h-0.5 data-[orientation=vertical]:group-data-[variant=underline]/segment-group:w-0.5 motion-reduce:transition-none!",
        "data-instant:transition-none",
        props.class,
      )}
    />
  );
};

const ROOT_KEYS = [
  ...machineKeys,
  "aria-label",
  "aria-labelledby",
  "children",
  "class",
  "variant",
] as const;

/**
 * Render a radio-backed segmented choice and its shared indicator.
 *
 * @param props - The machine's props, `variant`, and div props.
 * @returns The group.
 */
const SegmentGroup = (props: SegmentGroupProps): JSX.Element => {
  const machineProps = omit(props, "children", "class", "variant");
  const api = createZag(machine, connect, () => ({
    ...machineProps,
    orientation: props.orientation ?? "horizontal",
  }));
  const rest = omit(props, ...ROOT_KEYS);
  return (
    <SegmentGroupContext value={api}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": "segment-group", id: props.id },
          rest,
          api.getRootProps(),
          NO_LABEL_PART,
          {
            "aria-label": props["aria-label"],
            "aria-labelledby": props["aria-labelledby"],
          },
        )}
        class={cn(
          "group/segment-group relative flex gap-2 isolate data-[orientation=vertical]:flex-col data-[variant=underline]:gap-1 data-[variant=underline]:border-input data-[orientation=horizontal]:data-[variant=underline]:border-b data-[orientation=vertical]:data-[variant=underline]:border-l",
          props.class,
        )}
        data-variant={props.variant ?? "default"}
      >
        <SegmentGroupIndicator />
        {props.children}
      </div>
    </SegmentGroupContext>
  );
};

/**
 * Render one segment with its accessible hidden radio input.
 *
 * @param props - `value`, `disabled`, `invalid`, and label props.
 * @returns The segment.
 */
const SegmentGroupItem = (props: SegmentGroupItemProps): JSX.Element => {
  const api = useSegmentGroup();
  const rest = omit(
    props,
    "aria-label",
    "children",
    "class",
    "disabled",
    "invalid",
    "value",
  );
  const item = (): ItemProps => ({
    disabled: props.disabled,
    invalid: props.invalid,
    value: props.value,
  });
  return (
    <SegmentGroupItemContext value={item}>
      <label
        {...mergePartProps<ComponentProps<"label">>(
          { "data-slot": "segment-group-item" },
          rest,
          api.getItemProps(item()),
        )}
        class={cn(
          "relative cursor-pointer data-[orientation=vertical]:w-full data-[orientation=vertical]:justify-start rounded-[inherit] border border-transparent outline-none data-focus-visible:border-primary data-focus-visible:ring-[3px] data-focus-visible:ring-ring/32 data-disabled:pointer-events-none data-disabled:opacity-64",
          props.class,
        )}
        data-checked={api.value === props.value ? "" : undefined}
      >
        {props.children}
        <div {...api.getItemControlProps(item())} />
        <input
          {...mergePartProps<ComponentProps<"input">>(
            api.getItemHiddenInputProps(item()),
            // An item named by `aria-label` has no text part for the radio
            // to point at.
            props["aria-label"] === undefined ? undefined : NO_LABEL_PART,
            { "aria-label": props["aria-label"] },
          )}
        />
      </label>
    </SegmentGroupItemContext>
  );
};

/**
 * Name a segment with visible text.
 *
 * @param props - Span props; `class` is added to the text's own.
 * @returns The text.
 */
const SegmentGroupItemText = (props: ComponentProps<"span">): JSX.Element => {
  const api = useSegmentGroup();
  const item = useContext(SegmentGroupItemContext);
  const rest = omit(props, "class", "children");
  return (
    <span
      {...mergePartProps<ComponentProps<"span">>(
        { "data-slot": "segment-group-item-text" },
        rest,
        api.getItemTextProps(item()),
      )}
      class={cn("relative z-1", props.class)}
    >
      {props.children}
    </span>
  );
};

export {
  SegmentGroup,
  SegmentGroupIndicator,
  SegmentGroupItem,
  SegmentGroupItemText,
  useSegmentGroup,
};
export type { SegmentGroupItemProps, SegmentGroupProps, SegmentGroupVariant };

/**
 * The combobox popup: its positioner and its content box. The machine places
 * the positioner under the control; the content box holds the list.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { Portal } from "@solidjs/web";
import { cn } from "cn";
import { Show, omit } from "solid-js";

import { useComboboxRoot } from "./combobox-root.jsx";

/**
 * Places the popup against the control. `ComboboxContent` already includes
 * one: use this only to build a popup of your own.
 *
 * @param props - Div props; `class` is added to the positioner's own.
 * @returns The positioner.
 */
const ComboboxPositioner = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "combobox-positioner" },
        rest,
        api.getPositionerProps(),
      )}
      class={cn("isolate z-50", props.class)}
    >
      {props.children}
    </div>
  );
};

/**
 * The content box, wired to the machine and to the presence, without a
 * portal: an inline combobox puts it in the page. It renders nothing while
 * the popup is closed and done animating out.
 *
 * @param props - Div props and the part's slot.
 * @returns The box.
 */
const ComboboxContentElement = (
  props: ComponentProps<"div"> & { slot: string },
): JSX.Element => {
  const { api, presence } = useComboboxRoot();
  const rest = omit(props, "children", "slot");
  return (
    <Show when={presence.mounted()}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          { "data-slot": props.slot },
          rest,
          api.getContentProps(),
          // Last: they keep the box visible during its exit animation.
          presence.props(),
        )}
      >
        {props.children}
      </div>
    </Show>
  );
};

/**
 * The popup, with its portal and positioner. Put a `ComboboxList` inside.
 *
 * @param props - Div props for the box; `class` is added to the box's own.
 * @returns The popup, in a portal.
 */
const ComboboxContent = (props: ComponentProps<"div">): JSX.Element => {
  const { presence } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <Show when={presence.mounted()}>
      <Portal>
        <ComboboxPositioner>
          <ComboboxContentElement
            {...rest}
            class={cn(
              "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 *:data-[slot=input-group]:bg-input/30 *:data-[slot=input-group]:border-input/30 overflow-hidden rounded-lg shadow-md ring-1 duration-100 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:shadow-none data-[side=inline-start]:slide-in-from-end-2 data-[side=inline-end]:slide-in-from-start-2 cn-menu-target cn-menu-translucent group/combobox-content relative max-h-(--available-height) w-(--reference-width) min-w-(--reference-width) max-w-(--available-width) origin-(--transform-origin) data-[chips=true]:min-w-(--reference-width)",
              "motion-reduce:animate-none!",
              props.class,
            )}
            slot="combobox-content"
          >
            {props.children}
          </ComboboxContentElement>
        </ComboboxPositioner>
      </Portal>
    </Show>
  );
};

export { ComboboxContent, ComboboxContentElement, ComboboxPositioner };

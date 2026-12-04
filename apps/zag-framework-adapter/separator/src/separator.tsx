/**
 * The design system's separator: a line between groups of content. It has no
 * machine. It is nov-14's `ui-separator` without Ark's element factory.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

interface SeparatorProps extends ComponentProps<"div"> {
  /** Which way the line runs. Defaults to `horizontal`. */
  orientation?: "horizontal" | "vertical" | undefined;
}

/**
 * A separator. Themes find it by `data-slot="separator"` and
 * `data-orientation`.
 *
 * @param props - Div props, and `orientation`.
 * @returns The separator.
 */
const Separator = (props: SeparatorProps): JSX.Element => {
  const rest = omit(props, "orientation", "class");
  const orientation = (): "horizontal" | "vertical" =>
    props.orientation ?? "horizontal";
  return (
    <div
      aria-orientation={orientation()}
      class={cn(
        "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        orientation() === "horizontal" && "h-px w-full",
        orientation() === "vertical" && "h-full w-px",
        props.class,
      )}
      data-orientation={orientation()}
      data-slot="separator"
      // An `hr` cannot hold the vertical orientation's layout
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="separator"
      {...rest}
    />
  );
};

export { Separator };
export type { SeparatorProps };

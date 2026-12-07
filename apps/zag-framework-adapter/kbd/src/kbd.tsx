import type { ComponentProps, JSX } from "@solidjs/web";
import type { VariantProps } from "tailwind-variants";

import { cn } from "cn";
import { omit } from "solid-js";
import { tv } from "tailwind-variants";

const kbdVariants = tv({
  base: "in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 h-5 w-fit min-w-5 gap-1 rounded-sm px-1 font-sans text-xs font-medium [&_svg:not([class*='size-'])]:size-3 pointer-events-none inline-flex select-none items-center justify-center bg-muted text-foreground",
  defaultVariants: { variant: "default" },
  variants: { variant: { default: "", outline: "border border-border" } },
});

type KbdVariant = VariantProps<typeof kbdVariants>["variant"];

interface KbdProps extends ComponentProps<"kbd"> {
  /** `default` fills the key; `outline` draws a border around it. */
  variant?: KbdVariant | null | undefined;
}

/**
 * One key. Themes find it by `data-slot="kbd"` and `data-variant`.
 *
 * @param props - Native `<kbd>` props and `variant`.
 * @returns The key.
 */
const Kbd = (props: KbdProps): JSX.Element => {
  const rest = omit(props, "variant", "class");
  return (
    <kbd
      class={cn(
        kbdVariants({ variant: props.variant ?? "default" }),
        props.class,
      )}
      data-slot="kbd"
      data-variant={props.variant ?? "default"}
      {...rest}
    />
  );
};

/**
 * A chord of keys. It keeps the keys in press order, left to right, even
 * inside right-to-left content; pass `dir` to override that.
 *
 * @param props - Native `<kbd>` props.
 * @returns The group.
 */
const KbdGroup = (props: ComponentProps<"kbd">): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <kbd
      class={cn("gap-1 inline-flex items-center", props.class)}
      data-slot="kbd-group"
      dir="ltr"
      {...rest}
    />
  );
};

export { Kbd, KbdGroup, kbdVariants };
export type { KbdProps, KbdVariant };

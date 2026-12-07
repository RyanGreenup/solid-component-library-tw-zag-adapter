/**
 * The design system's text input. It has no machine: a text field is the
 * browser's own, so this file is only its sizes. It is nov-14's `ui-input`
 * without Ark's field wiring, which no part here uses.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { VariantProps } from "tailwind-variants";

import { cn } from "cn";
import { omit } from "solid-js";
import { tv } from "tailwind-variants";

const inputVariants = tv({
  base: "dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 md:text-sm w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      lg: "h-9",
      md: "h-8",
      sm: "h-7",
    },
  },
});

interface InputProps
  extends
    Omit<ComponentProps<"input">, "size">,
    VariantProps<typeof inputVariants> {}

/**
 * A text input. `size` sets its height; themes find it by `data-slot="input"`
 * and `data-size`.
 *
 * @param props - Input props, and `size`.
 * @returns The input.
 */
const Input = (props: InputProps): JSX.Element => {
  const rest = omit(props, "size", "type", "class");
  return (
    <input
      class={cn(inputVariants({ size: props.size ?? "md" }), props.class)}
      data-size={props.size ?? "md"}
      data-slot="input"
      type={props.type ?? "text"}
      {...rest}
    />
  );
};

export { Input, inputVariants };
export type { InputProps };

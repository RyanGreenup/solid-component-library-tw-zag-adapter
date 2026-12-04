/**
 * The design system's textarea. It has no machine. It is nov-14's
 * `ui-textarea` without Ark's field wiring, which no part here uses.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

type TextareaProps = ComponentProps<"textarea">;

/**
 * A multi-line text field that grows with its content. Themes find it by
 * `data-slot="textarea"`.
 *
 * @param props - Textarea props; `class` is added to the textarea's own.
 * @returns The textarea.
 */
const Textarea = (props: TextareaProps): JSX.Element => {
  const rest = omit(props, "class");
  return (
    <textarea
      class={cn(
        "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 rounded-lg border bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:ring-3 aria-invalid:ring-3 md:text-sm field-sizing-content flex min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
        props.class,
      )}
      data-slot="textarea"
      {...rest}
    />
  );
};

export { Textarea };
export type { TextareaProps };

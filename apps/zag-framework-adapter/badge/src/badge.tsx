import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { VariantProps } from "tailwind-variants";

import { cn } from "cn";
import { Show, omit } from "solid-js";
import { tv } from "tailwind-variants";

const badgeVariants = tv({
  base: [
    "h-5 gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium transition-all has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&>svg]:size-3! group/badge relative inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none",
  ],
  defaultVariants: {
    pill: false,
    size: "md",
    variant: "default",
  },
  variants: {
    pill: {
      true: "rounded-full",
    },
    size: {
      lg: "h-6.5 min-w-6.5 px-2 text-sm",
      md: "",
      sm: "h-5 min-w-5 px-1",
    },
    variant: {
      default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
      destructive:
        "bg-destructive/10 [a]:hover:bg-destructive/20 dark:focus-visible:ring-destructive/40 text-destructive dark:bg-destructive/20",
      ghost:
        "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
      info: [
        "bg-info/10",
        "text-info-foreground",
        "border-info/20",
        "focus-visible:border-info focus-visible:ring-info/50",
        "[a&]:hover:bg-info/20",
      ],
      link: "text-primary underline-offset-4 hover:underline",
      outline:
        "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
      secondary:
        "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
      success: [
        "bg-success/10",
        "text-success-foreground",
        "border-success/20",
        "focus-visible:border-success focus-visible:ring-success/20",
        "[a&]:hover:bg-success/20",
      ],
      warning: [
        "bg-warning/10",
        "text-warning-foreground",
        "border-warning/20",
        "focus-visible:border-warning focus-visible:ring-warning/20",
        "dark:focus-visible:ring-warning/40",
        "[a&]:hover:bg-warning/20",
      ],
    },
  },
});

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];

/**
 * What a `render` function receives: the badge's props, less its children and
 * its `ref`, which is typed for a span and cannot follow another element.
 */
type BadgePartProps = Omit<ComponentProps<"span">, "children" | "ref">;

/**
 * Span props, the variants, and `render`: another element, such as a link, to
 * draw in place of the `<span>`. Spread the props it is given onto that
 * element, which supplies its own children: a badge takes `render` or
 * children, never both. The lib's `RenderOrChildren` is the same rule; the
 * badge has no machine, so it does not depend on the lib for one type.
 */
type BadgeProps = Omit<ComponentProps<"span">, "children"> &
  VariantProps<typeof badgeVariants> &
  (
    | { children?: JSX.Element; render?: undefined }
    | {
        children?: never;
        render: (props: Accessor<BadgePartProps>) => JSX.Element;
      }
  );

/**
 * A badge. `variant`, `size` and `pill` pick its look; themes find it by
 * `data-slot="badge"`, `data-variant` and `data-size`.
 *
 * @param props - Span props, the variants above, and `render`.
 * @returns The badge.
 */
const Badge = (props: BadgeProps): JSX.Element => {
  const rest = omit(
    props,
    "variant",
    "size",
    "pill",
    "class",
    "render",
    "children",
    "ref",
  );
  const partProps = (): BadgePartProps => ({
    class: cn(
      badgeVariants({
        pill: props.pill ?? false,
        size: props.size ?? "md",
        variant: props.variant ?? "default",
      }),
      props.class,
    ),
    "data-pill": (props.pill ?? false) ? "true" : undefined,
    "data-size": props.size ?? "md",
    "data-slot": "badge",
    "data-variant": props.variant ?? "default",
    ...rest,
  });
  return (
    <Show
      fallback={
        <span ref={props.ref} {...partProps()}>
          {props.children}
        </span>
      }
      when={props.render}
    >
      {props.render?.(partProps)}
    </Show>
  );
};

export { Badge, badgeVariants };
export type { BadgePartProps, BadgeProps, BadgeVariant };

/**
 * The design system's button. It has no machine: a button is the browser's
 * own, so this file is only its variants and its loading state.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { VariantProps } from "tailwind-variants";

import { cn } from "cn";
import { Show, children, omit } from "solid-js";
import { tv } from "tailwind-variants";

const buttonVariants = tv({
  base: [
    "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-3 aria-invalid:ring-3 active:not-aria-[haspopup]:translate-y-px [&_svg:not([class*='size-'])]:size-4 group/button relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap outline-none transition-transform disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-disabled:pointer-events-none data-disabled:opacity-50",
    "aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "data-[state=loading]:pointer-events-none",
  ],
  defaultVariants: {
    clickEffect: true,
    pill: false,
    size: "md",
    variant: "default",
  },
  variants: {
    clickEffect: {
      true: "active:not-aria-[haspopup]:scale-[0.98]",
    },
    pill: {
      true: "rounded-full",
    },
    size: {
      /** shadcn/ui's name for `md`. */
      default:
        "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
      /** shadcn/ui's name for `icon-md`. */
      icon: "size-8",
      "icon-lg": "size-9",
      "icon-md": "size-8",
      "icon-sm":
        "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
      "icon-xl": "size-10 [&_svg:not([class*='size-'])]:size-5",
      "icon-xs":
        "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
      lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
      md: "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
      sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3.5",
      xl: "gap-1.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 h-10 px-4 text-base",
      xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3",
    },
    variant: {
      default: "bg-primary text-primary-foreground hover:bg-primary/80",
      destructive:
        "bg-destructive/10 hover:bg-destructive/20 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/20 text-destructive focus-visible:border-destructive/40 dark:hover:bg-destructive/30",
      ghost:
        "hover:bg-muted hover:text-foreground dark:hover:bg-muted/50 aria-expanded:bg-muted aria-expanded:text-foreground",
      link: "text-primary underline-offset-4 hover:underline",
      outline:
        "border-border bg-background hover:bg-muted hover:text-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50 aria-expanded:bg-muted aria-expanded:text-foreground",
      secondary:
        "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
    },
  },
  compoundVariants: [{ pill: true, class: "rounded-full" }],
});

interface ButtonProps
  extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Shrink slightly while pressed. Defaults to true. */
  clickEffect?: boolean;
  /** Show a spinner over the label and disable the button. */
  isLoading?: boolean;
}

/**
 * The button's `data-state`. `loading` wins over a `data-state` a machine's
 * trigger props pass in (`open`, `closed`), so a loading trigger still looks
 * and acts loading. Otherwise that state shows, or `idle`.
 *
 * @param isLoading - The `isLoading` prop.
 * @param given - The `data-state` the button was given, if any.
 * @returns The state to show.
 */
const stateOf = (isLoading: boolean | undefined, given: unknown): string => {
  if (isLoading ?? false) {
    return "loading";
  }
  return typeof given === "string" ? given : "idle";
};

/**
 * A button. `variant` and `size` pick its look; themes find it by
 * `data-button`, `data-variant` and `data-size`.
 *
 * @param props - Button props, and the variants above.
 * @returns The button.
 */
const Button = (props: ButtonProps): JSX.Element => {
  const rest = omit(
    props,
    "variant",
    "size",
    "clickEffect",
    "pill",
    "isLoading",
    "type",
    "disabled",
    "class",
    "children",
  );
  // Resolved once, so toggling `isLoading` moves the same nodes between the
  // idle and loading layouts instead of mounting the children again.
  const label = children(() => props.children);
  return (
    <button
      class={cn(
        buttonVariants({
          clickEffect: props.clickEffect ?? true,
          pill: props.pill ?? false,
          size: props.size ?? "md",
          variant: props.variant ?? "default",
        }),
        props.class,
      )}
      data-pill={(props.pill ?? false) || undefined}
      data-size={props.size ?? "md"}
      data-slot="button"
      data-variant={props.variant ?? "default"}
      disabled={props.disabled === true || (props.isLoading ?? false)}
      type={props.type ?? "button"}
      {...rest}
      aria-busy={(props.isLoading ?? false) ? "true" : undefined}
      // After the spread, so loading wins over a trigger's `data-state`.
      data-state={stateOf(props.isLoading, props["data-state"])}
      // Stays put when a caller replaces `data-slot`, as a dialog's close
      // button does, so themes can always find a button.
      data-button=""
    >
      <Show fallback={label()} when={props.isLoading ?? false}>
        {/*
          The label stays mounted and in the accessibility tree, so the button
          keeps its name and its idle width; only its paint is hidden. The
          wrapper repeats the button's own row layout and gap.
        */}
        <span class="flex items-center justify-center gap-[inherit] opacity-0">
          {label()}
        </span>
        <span
          aria-hidden="true"
          class="absolute inset-0 flex items-center justify-center"
        >
          <svg
            aria-label="Loading"
            class="size-4 animate-spin motion-reduce:animate-none"
            data-slot="spinner"
            fill="none"
            // An SVG cannot be replaced by the `output` element the rule suggests
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
            role="status"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
        </span>
      </Show>
    </button>
  );
};

export { Button, buttonVariants };
export type { ButtonProps };

/**
 * The chips of a multiple selection: a wrapping control, and one chip per
 * selected value.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import XIcon from "@lucide/solid/icons/x";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { Show, children, omit } from "solid-js";

import { useComboboxRoot } from "./combobox-root.jsx";

/**
 * A wrapping control for a multiple selection: chips, then a
 * `ComboboxFieldInput`.
 *
 * @param props - Div props; `class` is added to the control's own.
 * @returns The control.
 */
const ComboboxChips = (props: ComponentProps<"div">): JSX.Element => {
  const { api } = useComboboxRoot();
  const rest = omit(props, "class", "children");
  return (
    <div
      {...mergePartProps<ComponentProps<"div">>(
        { "data-slot": "combobox-chips" },
        rest,
        api.getControlProps(),
      )}
      class={cn(
        "dark:bg-input/30 border-input focus-within:border-ring focus-within:ring-ring/50 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 has-aria-invalid:border-destructive dark:has-aria-invalid:border-destructive/50 flex min-h-8 flex-wrap items-center gap-1 rounded-lg border bg-transparent bg-clip-padding px-2.5 py-1 text-sm transition-colors focus-within:ring-3 has-aria-invalid:ring-3 has-data-[slot=combobox-chip]:px-1",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
};

interface ComboboxChipProps extends ComponentProps<"span"> {
  /** Called when the chip's remove button is pressed. */
  onRemove?: (() => void) | undefined;
  /**
   * Show the remove button.
   *
   * @default true
   */
  showRemove?: boolean | undefined;
}

/**
 * One selected value, with a remove button unless `showRemove` is false.
 *
 * @param props - Span props, `onRemove` and `showRemove`.
 * @returns The chip.
 */
const ComboboxChip = (props: ComboboxChipProps): JSX.Element => {
  const rest = omit(props, "class", "children", "showRemove", "onRemove");
  const resolved = children(() => props.children);
  return (
    <span
      class={cn(
        "bg-muted text-foreground flex h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap has-data-[slot=combobox-chip-remove]:pe-0 has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50",
        props.class,
      )}
      data-slot="combobox-chip"
      {...rest}
    >
      {resolved()}
      <Show when={props.showRemove ?? true}>
        <Button
          // Named for the chip when its text is plain; a richer chip names
          // its own remove through `showRemove={false}` and a button of yours.
          aria-label={(() => {
            const label = resolved();
            return typeof label === "string" ? `Remove ${label}` : "Remove";
          })()}
          class="-ms-1 opacity-50 hover:opacity-100"
          data-slot="combobox-chip-remove"
          onClick={() => props.onRemove?.()}
          size="icon-xs"
          variant="ghost"
        >
          <XIcon
            aria-hidden="true"
            class="cn-combobox-chip-indicator-icon pointer-events-none"
          />
        </Button>
      </Show>
    </span>
  );
};

export { ComboboxChip, ComboboxChips };
export type { ComboboxChipProps };

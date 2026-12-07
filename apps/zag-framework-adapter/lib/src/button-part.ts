/**
 * A part drawn as a button: a dialog's trigger, a popover's close button, a
 * menu's trigger. Each merges its own defaults, the caller's props and the
 * machine's, then draws its own `<button>` or the element the caller's
 * `render` draws in its place. `ButtonPart` is that one rule, so each part
 * names only its slot and its machine's props.
 *
 * Written without JSX: the package is built by tsdown, which has no Solid JSX
 * transform. The calls below are what Solid's compiler emits for
 * `<Show fallback={<button type="button" {...merged()} />}>`, through
 * `dynamic` in place of the template it would build, so they serve the
 * browser and the server alike.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { dynamic } from "@solidjs/web";
import { Show, createComponent, merge, omit } from "solid-js";

import type { RenderOrChildren, RenderProp } from "./merge-props.js";

import { mergePartProps } from "./merge-props.js";

/** A `<button>`, as a component that `createComponent` can call. */
const NativeButton = dynamic(() => "button");

/** What a button part's `render` receives: a button's props, less children. */
type ButtonPartElementProps = Omit<ComponentProps<"button">, "children">;

/**
 * A button part's props: a button's, and `render` or children, never both.
 *
 * `Owned` names the props the machine sets and a caller's value cannot join.
 * `mergePartProps` runs both handlers and merges both styles, but any other
 * prop takes the machine's value, so a caller's would be dropped without a
 * word; the type refuses them instead. `never`, not only `Omit`, which lets a
 * hyphenated JSX attribute such as `aria-expanded` through unchecked.
 */
type ButtonPartProps<Owned extends string = never> = Omit<
  ComponentProps<"button">,
  Owned | "children"
> &
  Partial<Record<Owned, never>> &
  RenderOrChildren<ButtonPartElementProps>;

/** What a part passes to `ButtonPart`, beside the caller's props. */
interface ButtonPartOptions {
  /**
   * The part's own content. Looser than `ButtonPartProps`: a part may pass
   * content, such as a chevron, beside a caller's `render`, which then wins.
   */
  children?: JSX.Element;
  /** The part's defaults, such as its `data-slot`. The caller's win. */
  defaults?: ButtonPartElementProps | undefined;
  /** The machine's props for the part. They win over the caller's. */
  machineProps?: (() => object) | undefined;
  render?: RenderProp<ButtonPartElementProps> | undefined;
}

/**
 * Draw a part as a `<button type="button">`, or as the element `render`
 * draws, with the part's defaults, the caller's props and the machine's
 * merged in that order of authority (see `mergePartProps`). The `type` is a
 * default for the part's own button only: a form around it is not submitted,
 * and the machine or the caller may still set another.
 *
 * @example
 * const DialogClose = (props: ButtonPartProps<"type">): JSX.Element => {
 *   const dialog = useDialogContext();
 *   return (
 *     <ButtonPart
 *       {...props}
 *       defaults={{ "data-slot": "dialog-close" }}
 *       machineProps={() => dialog.api.getCloseTriggerProps()}
 *     />
 *   );
 * };
 *
 * @param props - The caller's button props and `render`, and the options above.
 * @returns The button, or what `render` draws.
 */
const ButtonPart = (
  props: ButtonPartElementProps & ButtonPartOptions,
): JSX.Element => {
  const caller = omit(props, "children", "defaults", "machineProps", "render");
  const merged = (): ButtonPartElementProps =>
    mergePartProps<ComponentProps<"button">>(
      props.defaults,
      caller,
      props.machineProps?.(),
    );
  return createComponent(Show<RenderProp<ButtonPartElementProps>>, {
    get fallback(): JSX.Element {
      return createComponent(
        NativeButton,
        merge({ type: "button" as const }, merged, {
          get children(): JSX.Element {
            return props.children;
          },
        }),
      );
    },
    get when() {
      return props.render;
    },
    get children(): JSX.Element {
      return props.render?.(merged);
    },
  });
};

export { ButtonPart };
export type { ButtonPartElementProps, ButtonPartOptions, ButtonPartProps };

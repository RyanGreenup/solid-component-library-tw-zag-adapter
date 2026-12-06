/**
 * The parts that arrange a dialog's content: header, title, description, body
 * and footer. Only the title and the description touch the machine, which
 * needs their ids to label the box.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { Show, children, omit } from "solid-js";

import {
  bodyClass,
  bodyScrollFadeClass,
  buttonClass,
  descriptionClass,
  footerClass,
  footerCloseClass,
  headerClass,
  titleClass,
} from "./dialog-classes.js";
import { DialogClose, useDialogContext } from "./dialog.jsx";

/**
 * The dialog's accessible name.
 *
 * @param props - Heading props; `class` is added to the title's own.
 * @returns The heading.
 */
const DialogTitle = (props: ComponentProps<"h2">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class", "children");
  return (
    <h2
      data-slot="dialog-title"
      {...rest}
      {...dialog.api.getTitleProps()}
      class={[titleClass, props.class]}
    >
      {props.children}
    </h2>
  );
};

/**
 * The dialog's accessible description.
 *
 * @param props - Paragraph props; `class` is added to the description's own.
 * @returns The paragraph.
 */
const DialogDescription = (props: ComponentProps<"p">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class", "children");
  return (
    <p
      data-slot="dialog-description"
      {...rest}
      {...dialog.api.getDescriptionProps()}
      class={[descriptionClass, props.class]}
    >
      {props.children}
    </p>
  );
};

interface DialogHeaderProps extends Omit<ComponentProps<"div">, "title"> {
  description?: string | undefined;
  title?: string | undefined;
}

/**
 * The top of the box. Give it `title` and `description`, or children; a child
 * that is plain text becomes the title.
 *
 * @param props - Div props, and the two texts.
 * @returns The header.
 */
const DialogHeader = (props: DialogHeaderProps): JSX.Element => {
  const rest = omit(props, "class", "title", "description", "children");
  const resolved = children(() => props.children);
  return (
    <div data-slot="dialog-header" {...rest} class={[headerClass, props.class]}>
      <Show when={props.title}>
        <DialogTitle>{props.title}</DialogTitle>
      </Show>
      <Show when={props.description}>
        <DialogDescription>{props.description}</DialogDescription>
      </Show>
      <Show
        fallback={resolved()}
        when={
          (props.title === undefined || props.title === "") &&
          typeof resolved() === "string"
        }
      >
        <DialogTitle>{resolved()}</DialogTitle>
      </Show>
    </div>
  );
};

interface DialogBodyProps extends ComponentProps<"div"> {
  /** Fade the top and bottom edges while there is more to scroll. */
  scrollFade?: boolean | undefined;
}

/**
 * The dialog's main content. It scrolls when the box runs out of height.
 *
 * @param props - Div props, and `scrollFade`.
 * @returns The body.
 */
const DialogBody = (props: DialogBodyProps): JSX.Element => {
  const rest = omit(props, "scrollFade", "class", "children");
  return (
    <div
      data-slot="dialog-body"
      {...rest}
      class={[
        bodyClass,
        (props.scrollFade ?? false) && bodyScrollFadeClass,
        props.class,
      ]}
    >
      {props.children}
    </div>
  );
};

interface DialogFooterProps extends ComponentProps<"div"> {
  /** Show a footer close button. Defaults to false. */
  showCloseButton?: boolean | undefined;
}

/**
 * The bar of actions along the bottom of the box.
 *
 * @param props - Div props, and `showCloseButton`.
 * @returns The footer.
 */
const DialogFooter = (props: DialogFooterProps): JSX.Element => {
  const rest = omit(props, "class", "showCloseButton", "children");
  return (
    <div data-slot="dialog-footer" {...rest} class={[footerClass, props.class]}>
      {props.children}
      <Show when={props.showCloseButton ?? false}>
        <DialogClose
          class={[buttonClass, footerCloseClass]}
          data-button=""
          data-size="md"
          data-variant="outline"
        >
          Close
        </DialogClose>
      </Show>
    </div>
  );
};

export {
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
};
export type { DialogBodyProps, DialogFooterProps, DialogHeaderProps };

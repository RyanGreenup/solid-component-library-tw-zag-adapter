/**
 * The parts that arrange a dialog's content: header, title, description, body
 * and footer. Only the title and the description touch the machine, which
 * needs their ids to label the box.
 */
import type { ComponentProps, JSX } from "@solidjs/web";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { ScrollArea } from "@ryangreenup/zag-framework-adapter-scroll-area";
import { cn } from "cn";
import { Show, children, omit } from "solid-js";

import { DialogClose, useDialogContext } from "./dialog.jsx";

/**
 * The dialog's accessible name.
 *
 * @param props - Heading props; `class` is merged with the title's own.
 * @returns The heading.
 */
const DialogTitle = (props: ComponentProps<"h2">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class");
  return (
    <h2
      {...mergePartProps<ComponentProps<"h2">>(
        { "data-slot": "dialog-title" },
        rest,
        dialog.api.getTitleProps(),
      )}
      class={cn("text-base leading-none font-medium font-heading", props.class)}
    >
      {props.children}
    </h2>
  );
};

/**
 * The dialog's accessible description.
 *
 * @param props - Paragraph props; `class` is merged with the description's
 *   own.
 * @returns The paragraph.
 */
const DialogDescription = (props: ComponentProps<"p">): JSX.Element => {
  const dialog = useDialogContext();
  const rest = omit(props, "class");
  return (
    <p
      {...mergePartProps<ComponentProps<"p">>(
        { "data-slot": "dialog-description" },
        rest,
        dialog.api.getDescriptionProps(),
      )}
      class={cn(
        "text-muted-foreground *:[a]:hover:text-foreground text-sm *:[a]:underline *:[a]:underline-offset-3",
        props.class,
      )}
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
    <div
      data-slot="dialog-header"
      {...rest}
      class={cn("gap-2 flex flex-col", props.class)}
    >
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
  /** Fade the edges of the scroll area. Defaults to false. */
  scrollFade?: boolean | undefined;
}

/**
 * The dialog's main content, in a scroll area: it scrolls when the box runs
 * out of height.
 *
 * @param props - Div props for the content, and `scrollFade`.
 * @returns The body.
 */
const DialogBody = (props: DialogBodyProps): JSX.Element => {
  const rest = omit(props, "scrollFade", "class", "children");
  return (
    <ScrollArea class="min-h-0 flex-1" scrollFade={props.scrollFade ?? false}>
      <div
        data-slot="dialog-body"
        {...rest}
        class={cn(
          "p-(--space)",
          "in-[[data-slot=dialog-content]:has([data-slot=dialog-header])]:pt-0",
          "in-[[data-slot=dialog-content]:has([data-slot=dialog-footer]:not(.border-t))]:pb-1",
          props.class,
        )}
      >
        {props.children}
      </div>
    </ScrollArea>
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
    <div
      data-slot="dialog-footer"
      {...rest}
      class={cn(
        "bg-muted/50 -mx-4 -mb-4 rounded-b-xl border-t p-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        props.class,
      )}
    >
      {props.children}
      <Show when={props.showCloseButton ?? false}>
        <DialogClose
          render={(close) => (
            <Button {...close()} variant="outline">
              Close
            </Button>
          )}
        />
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

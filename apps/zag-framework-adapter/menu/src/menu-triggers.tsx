/**
 * What opens a menu: a button beside which it opens, or an area that opens
 * it where it is right-clicked.
 */
import type { RenderOrChildren } from "@ryangreenup/zag-framework-adapter-lib";
import type { ComponentProps, JSX } from "@solidjs/web";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { Show, omit, onSettled } from "solid-js";

import { useMenuState } from "./menu.jsx";

/** What a `render` function receives: a button's props, less its children. */
type MenuButtonPartProps = Omit<ComponentProps<"button">, "children">;

/**
 * Button props, and `render`: another element, such as a `Button`, to draw in
 * place of the part's own `<button>`. Spread the props it is given onto that
 * element, which supplies its own children: a part takes `render` or
 * children, never both.
 */
type MenuButtonProps = Omit<ComponentProps<"button">, "children"> &
  RenderOrChildren<MenuButtonPartProps>;

/**
 * A button wired to the machine, or the element `render` draws in its place.
 *
 * @param props - Button props, `render`, the part's defaults and its machine
 *   props.
 * @returns The button.
 */
const ButtonPart = (
  props: MenuButtonProps & {
    defaults: MenuButtonPartProps;
    machineProps: () => MenuButtonPartProps;
  },
): JSX.Element => {
  const rest = omit(props, "render", "machineProps", "defaults");
  const merged = (): MenuButtonPartProps =>
    mergePartProps<ComponentProps<"button">>(
      props.defaults,
      rest,
      props.machineProps(),
    );
  return (
    <Show
      fallback={
        <button type="button" {...merged()}>
          {props.children}
        </button>
      }
      when={props.render}
    >
      {props.render?.(merged)}
    </Show>
  );
};

/**
 * The element that opens and closes the menu.
 *
 * @param props - Button props, and `render`. Your handlers run before the
 *   machine's.
 * @returns The trigger.
 */
const MenuTrigger = (props: MenuButtonProps): JSX.Element => {
  const menu = useMenuState();
  const contentId = (): string | undefined => {
    const id: unknown = menu.api.getTriggerProps()["aria-controls"];
    return typeof id === "string" ? id : undefined;
  };
  return (
    <ButtonPart
      {...props}
      defaults={{ "data-slot": "menu-trigger" }}
      machineProps={() => ({
        ...menu.api.getTriggerProps(),
        // Point at the box only while it is in the DOM.
        "aria-controls": menu.presence.mounted() ? contentId() : undefined,
      })}
    />
  );
};

/**
 * An area that opens the menu where it is right-clicked, or long-pressed on
 * touch. It is a button of type `button`, so an ordinary click does not
 * submit a form around it; `render` puts another element in its place.
 *
 * @param props - Button props, and `render`; `class` is added to its own.
 * @returns The area.
 */
const MenuContextTrigger = (props: MenuButtonProps): JSX.Element => {
  const menu = useMenuState();
  const rest = omit(props, "class");
  // The box then opens below and after the pointer by default.
  onSettled(() => {
    menu.setContextTrigger(true);
    return () => {
      menu.setContextTrigger(false);
    };
  });
  return (
    <ButtonPart
      {...rest}
      defaults={{
        class: cn("cursor-default", props.class),
        "data-slot": "menu-context-trigger",
      }}
      machineProps={() => menu.api.getContextTriggerProps()}
    />
  );
};

export { MenuContextTrigger, MenuTrigger };
export type { MenuButtonPartProps, MenuButtonProps };

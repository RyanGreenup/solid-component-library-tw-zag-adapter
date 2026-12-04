/**
 * A menu: the root, which runs the machine, and the context its parts read.
 * Opening, highlighting, typeahead, submenu pointer intent, dismissal and
 * placement are `@zag-js/menu`, so this file is the machine behind
 * `createZag` and the wiring between a submenu and its parent. The parts and
 * their classes follow nov-14's `ui-menu`, which ran the same machine through
 * Ark UI, and nov-14's `ui-context-menu` is folded in as `MenuContextTrigger`.
 *
 * The triggers are in `menu-triggers.tsx`, the floating box and submenu parts
 * in `menu-content.tsx`, and the items in `menu-items.tsx`.
 */
import type { Presence } from "@ryangreenup/zag-framework-adapter-lib";
import type { JSX } from "@solidjs/web";
import type {
  Api,
  Point,
  PositioningOptions,
  Props,
  Service,
} from "@zag-js/menu";
import type { Accessor } from "solid-js";

import {
  createPresence,
  createZag,
} from "@ryangreenup/zag-framework-adapter-lib";
import { connect, machine } from "@zag-js/menu";
import {
  createContext,
  createEffect,
  createSignal,
  omit,
  useContext,
} from "solid-js";

/** The machine's props, the presence options, and the parts. */
interface MenuProps extends Partial<Omit<Props, "anchorPoint" | "id">> {
  /**
   * Open at this point, in viewport pixels, instead of beside a trigger. Use
   * it with a controlled `open` to show the menu where the user clicked on a
   * canvas or any element without a trigger of its own.
   */
  anchorPoint?: Point | null | undefined;
  children?: JSX.Element;
  id?: string | undefined;
  /** Do not mount the box until it first opens. Defaults to true. */
  lazyMount?: boolean | undefined;
  /** Unmount the box once it has closed. Defaults to true. */
  unmountOnExit?: boolean | undefined;
}

/** A running menu: what the parts read. */
interface MenuContextValue {
  api: Api;
  /** The reading direction the menu was given, which submenus inherit. */
  dir: () => "ltr" | "rtl" | undefined;
  /** The menu this one is a submenu of, if any. */
  parent: MenuContextValue | undefined;
  presence: Presence;
  /** The machine, for wiring a submenu to its parent. */
  service: () => Service | undefined;
  /** Record whether a `MenuContextTrigger` is mounted. */
  setContextTrigger: (mounted: boolean) => void;
}

const MenuContext = createContext<MenuContextValue>();
// The same value, read by a nested `Menu` to find its parent. Empty at the
// top: Solid treats an undefined value as no provider at all.
const ParentMenuContext = createContext<{ menu?: MenuContextValue }>({});

/**
 * The menu the calling part belongs to.
 *
 * @returns The context. Throws outside a `Menu`.
 */
const useMenuState = (): MenuContextValue => useContext(MenuContext);

/**
 * The running menu the calling part belongs to. Use it to build a part of
 * your own, or to call `setOpen` and `reposition`.
 *
 * @returns The machine's API. Throws outside a `Menu`.
 */
const useMenu = (): Api => useMenuState().api;

/**
 * A rectangle of no size at a point: what the machine places the box against
 * when it opens at a point.
 *
 * @param point - The point, in viewport pixels.
 * @returns An element-like object with that rectangle.
 */
const virtualElementAt = (
  point: Point,
): { getBoundingClientRect: () => DOMRect } => ({
  getBoundingClientRect: () =>
    DOMRect.fromRect({ height: 0, width: 0, x: point.x, y: point.y }),
});

/**
 * Where the box goes: below the trigger's end edge, or below and after the
 * pointer when the menu opens at a point. The caller's `positioning` wins.
 *
 * @param props - The menu's props.
 * @param atPointer - Whether a `MenuContextTrigger` is mounted.
 * @returns The machine's positioning options.
 */
const positioningFor = (
  props: MenuProps,
  atPointer: boolean,
): PositioningOptions => {
  const point = props.anchorPoint;
  // One object per point: the machine restarts its tracking whenever the
  // anchor it is handed is a different object.
  const anchor =
    point === undefined || point === null ? undefined : virtualElementAt(point);
  const placement: PositioningOptions["placement"] =
    anchor !== undefined || atPointer ? "bottom-start" : "bottom-end";
  return {
    placement,
    ...props.positioning,
    // The machine's own `anchorPoint` is set only by its context trigger, so
    // a point given here is placed through the anchor instead.
    ...(anchor !== undefined && { getAnchorElement: () => anchor }),
  };
};

/**
 * Move the open box when `anchorPoint` changes. Only the numbers are tracked:
 * the API's functions are new on every update, and calling `reposition`
 * makes one.
 *
 * @param api - The menu's API.
 * @param point - The menu's anchor point.
 */
const createAnchorPointFollower = (
  api: Api,
  point: Accessor<Point | null | undefined>,
): void => {
  createEffect(
    () => ({ open: api.open, x: point()?.x, y: point()?.y }),
    (current) => {
      if (current.open && current.x !== undefined) {
        api.reposition();
      }
    },
  );
};

/**
 * Register a submenu with its parent, and the parent with it. Call it after
 * `createZag`: its effect then runs after the machine has started, and a
 * machine ignores events until then.
 *
 * @param api - The submenu's API.
 * @param parent - The parent menu, if any.
 * @param service - The submenu's machine.
 */
const createParentLink = (
  api: Api,
  parent: MenuContextValue | undefined,
  service: () => Service | undefined,
): void => {
  createEffect(
    () => api.open,
    () => {
      const child = service();
      const parentService = parent?.service();
      if (parent !== undefined && parentService && child) {
        parent.api.setChild(child);
        api.setParent(parentService);
      }
    },
  );
};

/**
 * The root of a menu. It renders nothing itself: put a `MenuTrigger` (or a
 * `MenuContextTrigger`) and a `MenuContent` inside. Nested inside another
 * menu's content, it is a submenu: see `MenuSub`.
 *
 * @param props - The machine's props, `anchorPoint`, the presence options and
 *   the parts.
 * @returns The parts.
 */
const Menu = (props: MenuProps): JSX.Element => {
  const parent = useContext(ParentMenuContext).menu;
  const machineProps = omit(
    props,
    "anchorPoint",
    "children",
    "dir",
    "lazyMount",
    "positioning",
    "unmountOnExit",
  );
  const [contextTrigger, setContextTrigger] = createSignal(false);
  const dir = (): "ltr" | "rtl" | undefined => props.dir ?? parent?.dir();

  // `connect` is handed the machine on every call; a submenu needs it.
  const kept: { service?: Service } = {};
  const connectAndKeep = (
    running: Service,
    normalize: Parameters<typeof connect>[1],
  ): Api => {
    kept.service = running;
    return connect(running, normalize);
  };
  const api = createZag(machine, connectAndKeep, () => ({
    ...machineProps,
    dir: dir(),
    positioning: positioningFor(props, contextTrigger()),
  }));
  const presence = createPresence(() => ({
    lazyMount: props.lazyMount ?? true,
    present: api.open,
    unmountOnExit: props.unmountOnExit ?? true,
  }));
  createAnchorPointFollower(api, () => props.anchorPoint);
  createParentLink(api, parent, () => kept.service);

  const value: MenuContextValue = {
    api,
    dir,
    parent,
    presence,
    service: () => kept.service,
    setContextTrigger: (mounted) => {
      setContextTrigger(mounted);
    },
  };
  return (
    <MenuContext value={value}>
      <ParentMenuContext value={{ menu: value }}>
        {props.children}
      </ParentMenuContext>
    </MenuContext>
  );
};

/**
 * A submenu: a `Menu` nested inside another menu's content. Put a
 * `MenuSubTrigger` and a `MenuSubContent` inside. It takes the parent's
 * reading direction unless given its own `dir`.
 *
 * @param props - As for `Menu`.
 * @returns The parts.
 */
const MenuSub = (props: MenuProps): JSX.Element => <Menu {...props} />;

export { Menu, MenuSub, useMenu, useMenuState };
export type { MenuContextValue, MenuProps };

/**
 * The owner of the sidebar's state, and the wrapper its parts are laid out
 * in. The state is two booleans, so there is no machine here.
 */
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { createEffect, createSignal, omit } from "solid-js";

import type { SidebarContextValue } from "./context.js";

import { SidebarContext } from "./context.js";
import { useIsMobile } from "./use-is-mobile.js";

interface SidebarProviderProps extends ComponentProps<"div"> {
  /** Where the desktop sidebar starts. Defaults to true, expanded. */
  defaultOpen?: boolean | undefined;
  /** Called with the next state. With it, `open` is yours to update. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The desktop state, controlled. */
  open?: boolean | undefined;
  /**
   * Keep desktop changes in the `sidebar_state` cookie for seven days.
   * Defaults to true.
   */
  persist?: boolean | undefined;
  /** Toggle on Ctrl+B and Meta+B. Defaults to true. */
  shortcut?: boolean | undefined;
}

const createSidebarState = (
  props: SidebarProviderProps,
  dir: Accessor<"ltr" | "rtl">,
): SidebarContextValue => {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = createSignal(false);
  const [internalOpen, setInternalOpen] = createSignal(
    () => props.defaultOpen ?? true,
  );
  const open = (): boolean => props.open ?? internalOpen();
  const setOpen = (value: boolean): void => {
    if (props.onOpenChange === undefined) {
      setInternalOpen(value);
    } else {
      props.onOpenChange(value);
    }
    if (props.persist !== false) {
      // oxlint-disable-next-line unicorn/no-document-cookie -- written at once and scoped to the path, in every browser
      document.cookie = `sidebar_state=${value}; path=/; max-age=604800`;
    }
  };
  return {
    get dir() {
      return dir();
    },
    get isMobile() {
      return isMobile();
    },
    get open() {
      return open();
    },
    get openMobile() {
      return openMobile();
    },
    setOpen,
    setOpenMobile: (value): void => {
      setOpenMobile(value);
    },
    get state() {
      return open() ? "expanded" : "collapsed";
    },
    toggleSidebar: (): void => {
      if (isMobile()) {
        setOpenMobile((value) => !value);
      } else {
        setOpen(!open());
      }
    },
  };
};

/**
 * Read the text direction an element inherits. `:dir()` reads it from the
 * DOM, where `getComputedStyle` would make the browser compute the styles of
 * the whole page while a paint is pending.
 *
 * @param element - The element to read.
 * @returns Its direction.
 */
const inheritedDirection = (element: Element): "ltr" | "rtl" => {
  try {
    return element.matches(":dir(rtl)") ? "rtl" : "ltr";
  } catch {
    // No `:dir()` support (jsdom): read the nearest explicit attribute.
    return element.closest("[dir]")?.getAttribute("dir") === "rtl"
      ? "rtl"
      : "ltr";
  }
};

/**
 * Toggle the sidebar on Ctrl+B or Meta+B, unless the key was already handled
 * or the focus is in editable content.
 *
 * @param enabled - Whether to listen.
 * @param toggle - What the keys run.
 */
const createShortcut = (
  enabled: Accessor<boolean>,
  toggle: () => void,
): void => {
  const onKeyDown = (event: KeyboardEvent): void => {
    const editing =
      event.target instanceof HTMLElement && event.target.isContentEditable;
    if (
      event.key === "b" &&
      (event.metaKey || event.ctrlKey) &&
      !event.defaultPrevented &&
      !editing
    ) {
      event.preventDefault();
      toggle();
    }
  };
  createEffect(enabled, (on): (() => void) | undefined => {
    if (!on) {
      return undefined;
    }
    globalThis.addEventListener("keydown", onKeyDown);
    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
    };
  });
};

/**
 * The root of a sidebar layout. Put a `Sidebar` and a `SidebarInset` inside.
 * Uncontrolled it starts expanded; `open` with `onOpenChange` controls it.
 *
 * @param props - Div props for the wrapper, and the options above. Set the
 *   widths with `--sidebar-width` and `--sidebar-width-icon` in `style`.
 * @returns The wrapper.
 */
const SidebarProvider = (props: SidebarProviderProps): JSX.Element => {
  const rest = omit(
    props,
    "defaultOpen",
    "open",
    "onOpenChange",
    "persist",
    "shortcut",
    "class",
  );
  const [dir, setDir] = createSignal<"ltr" | "rtl">("ltr");
  const state = createSidebarState(props, dir);
  const wrapper: { current?: HTMLDivElement } = {};
  // The direction can only change with what the wrapper renders.
  createEffect(
    () => [state.isMobile, state.open, state.openMobile],
    () => {
      setDir(inheritedDirection(wrapper.current ?? document.documentElement));
    },
  );
  createShortcut(() => props.shortcut ?? true, state.toggleSidebar);
  return (
    <SidebarContext value={state}>
      <div
        {...mergePartProps<ComponentProps<"div">>(
          {
            "data-slot": "sidebar-wrapper",
            ref: (element: HTMLDivElement) => {
              wrapper.current = element;
            },
            style: {
              "--sidebar-width": "16rem",
              "--sidebar-width-icon": "3rem",
            },
          },
          rest,
        )}
        class={cn(
          "group/sidebar-wrapper relative flex min-h-svh w-full md:has-data-[variant=inset]:bg-sidebar",
          props.class,
        )}
      >
        {props.children}
      </div>
    </SidebarContext>
  );
};

export { SidebarProvider };
export type { SidebarProviderProps };

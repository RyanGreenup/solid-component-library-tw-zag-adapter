import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";

import { createContext, createSignal, useContext } from "solid-js";

interface AppState {
  setSidebarOpen: (open: boolean) => void;
  sidebarOpen: () => boolean;
}

const AppStateContext = createContext<AppState>();

/**
 * Holds the UI state that every route shares, so that it survives
 * navigation.
 *
 * @param props - The app, as children.
 * @returns The provider around the children.
 */
const AppStateProvider = (props: ParentProps): JSX.Element => {
  const [sidebarOpen, setSidebarOpen] = createSignal(true);
  const state: AppState = {
    setSidebarOpen: (open) => {
      setSidebarOpen(open);
    },
    sidebarOpen,
  };
  return <AppStateContext value={state}>{props.children}</AppStateContext>;
};

/**
 * Reads the shared UI state.
 *
 * @returns The state of `AppStateProvider`. Throws outside one.
 */
const useAppState = (): AppState => useContext(AppStateContext);

export { AppStateProvider, useAppState };

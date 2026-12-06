import type { Accessor } from "solid-js";

import { createSignal, onSettled } from "solid-js";

/**
 * The part of a store that the adapter needs. Nanostores atoms, such as
 * `$likec4model` from the `likec4:model/<project>` Vite module, match it.
 */
export interface ReadableStore<T> {
  /** Returns the current value. */
  get: () => T;
  /**
   * Calls the listener after each change, without calling it for the
   * current value.
   * @returns A function that removes the listener.
   */
  listen: (listener: () => void) => () => void;
}

/**
 * Reads a framework-neutral store as a Solid accessor. The accessor starts
 * with the store's current value and follows its changes, such as model
 * updates from Vite HMR, until the owning component is disposed.
 * @param store - The store to read, such as a nanostores atom.
 * @returns An accessor for the store's latest value.
 */
export function createStoreAccessor<T>(
  store: Readonly<ReadableStore<T>>,
): Accessor<T> {
  // The function form also covers stores whose value is itself a function.
  const [value, setValue] = createSignal<T>(() => store.get());
  onSettled(() =>
    // Re-read the store: listeners receive a readonly view of the value.
    store.listen(() => {
      const next = store.get();
      setValue(() => next);
    }),
  );
  return value;
}

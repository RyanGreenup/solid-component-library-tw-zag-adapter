import { createRoot, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { ReadableStore } from "../src/store";

import { createStoreAccessor } from "../src/store";

vi.setConfig({ testTimeout: 5000 });

interface TestStore<T> extends ReadableStore<T> {
  set: (value: T) => void;
  listenerCount: () => number;
}

function testStore<T>(initial: T): TestStore<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    listen: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set: (next) => {
      value = next;
      for (const listener of listeners) {
        listener();
      }
    },
    listenerCount: () => listeners.size,
  };
}

const first = (): string => "first";
const second = (): string => "second";

/** Creates the accessor under a root, as a component would. */
function mount<T>(store: Readonly<ReadableStore<T>>): {
  value: () => T;
  dispose: () => void;
} {
  const mounted = createRoot((dispose) => ({
    value: createStoreAccessor(store),
    dispose,
  }));
  flush();
  return mounted;
}

// Store changes arrive from outside Solid, as nanostores and HMR updates do.
describe("createStoreAccessor", () => {
  it("starts with the current value and follows changes", () => {
    const store = testStore(1);
    const { value, dispose } = mount(store);

    expect(value()).toBe(1);

    store.set(2);
    flush();

    expect(value()).toBe(2);

    dispose();
  });

  it("keeps function values instead of calling them", () => {
    const store = testStore(first);
    const { value, dispose } = mount(store);

    expect(value()).toBe(first);

    store.set(second);
    flush();

    expect(value()).toBe(second);

    dispose();
  });

  it("stops listening when the owner is disposed", () => {
    const store = testStore("a");
    const { dispose } = mount(store);

    expect(store.listenerCount()).toBe(1);

    dispose();

    expect(store.listenerCount()).toBe(0);
  });
});

import type { JSX } from "@solidjs/web";

import { cleanup, render } from "@solidjs/testing-library";
import { createEffect, createRoot, createSignal, flush, For } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Virtualizer } from "../src/virtual";

import { createVirtualizer } from "../src/virtual";

vi.setConfig({ testTimeout: 5000 });

const ITEM_HEIGHT = 20;
const VIEWPORT_HEIGHT = 200;
const ITEM_COUNT = 1000;
const OVERSCAN = 2;
const VISIBLE_ITEMS = VIEWPORT_HEIGHT / ITEM_HEIGHT;

type ListVirtualizer = Virtualizer<HTMLDivElement, HTMLDivElement>;

interface ListProps {
  count?: number;
  isMeasured?: boolean;
  isScrollElementHidden?: boolean;
  onChange?: () => void;
  onVirtualizer?: (virtualizer: ListVirtualizer) => void;
}

const List = (props: ListProps): JSX.Element => {
  const [scrollElement, setScrollElement] = createSignal<HTMLDivElement>();
  const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    get count() {
      return props.count ?? ITEM_COUNT;
    },
    estimateSize: () => ITEM_HEIGHT,
    getScrollElement: () =>
      // oxlint-disable-next-line unicorn/no-null -- virtual-core takes null for "no element yet"
      props.isScrollElementHidden === true ? null : (scrollElement() ?? null),
    onChange: () => {
      props.onChange?.();
    },
    overscan: OVERSCAN,
  });
  return (
    <div
      data-testid="scroller"
      ref={(element) => {
        setScrollElement(element);
        props.onVirtualizer?.(virtualizer);
      }}
      style={{ height: `${VIEWPORT_HEIGHT}px`, overflow: "auto" }}
    >
      <div
        data-testid="sizer"
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: "relative",
        }}
      >
        <For each={virtualizer.getVirtualItems()}>
          {(item) => (
            <div
              data-index={item.index}
              data-testid="item"
              ref={(element) => {
                if (props.isMeasured === true) {
                  // A ref runs before `data-index` is set, which virtual-core reads
                  queueMicrotask(() => {
                    virtualizer.measureElement(element);
                  });
                }
              }}
              style={{
                height: `${ITEM_HEIGHT * 2}px`,
                position: "absolute",
                top: `${item.start}px`,
              }}
            >
              {item.index}
            </div>
          )}
        </For>
      </div>
    </div>
  );
};

const one = (testId: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(
    `[data-testid="${testId}"]`,
  );
  if (element === null) {
    throw new Error(`No element has the test id ${testId}`);
  }
  return element;
};

const renderedIndexes = (): number[] =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-testid="item"]'),
    (item) => Number(item.textContent),
  );

const sizerHeight = (): string => one("sizer").style.height;

describe("createVirtualizer", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders only the items in the viewport plus the overscan", async () => {
    render(() => <List />);

    await vi.waitFor(() => {
      expect(renderedIndexes()).toHaveLength(VISIBLE_ITEMS + OVERSCAN);
    });

    expect(renderedIndexes()[0]).toBe(0);
    expect(sizerHeight()).toBe(`${ITEM_COUNT * ITEM_HEIGHT}px`);
  });

  it("renders the items at the new offset after a scroll", async () => {
    const firstVisible = 500;
    render(() => <List />);

    one("scroller").scrollTop = firstVisible * ITEM_HEIGHT;

    await vi.waitFor(() => {
      expect(renderedIndexes()[0]).toBe(firstVisible - OVERSCAN);
    });

    expect(renderedIndexes()).toContain(firstVisible + VISIBLE_ITEMS - 1);
  });

  it("follows an option getter that changes", async () => {
    const [count, setCount] = createSignal(ITEM_COUNT);
    render(() => <List count={count()} />);
    await vi.waitFor(() => {
      expect(renderedIndexes()).not.toHaveLength(0);
    });

    setCount(3);
    flush();

    expect(renderedIndexes()).toStrictEqual([0, 1, 2]);
    expect(sizerHeight()).toBe(`${3 * ITEM_HEIGHT}px`);
  });

  it("measures a scroll element that arrives after creation", async () => {
    const [isHidden, setIsHidden] = createSignal(true);
    render(() => <List isScrollElementHidden={isHidden()} />);
    await vi.waitFor(() => {
      expect(sizerHeight()).toBe(`${ITEM_COUNT * ITEM_HEIGHT}px`);
    });

    expect(renderedIndexes()).toStrictEqual([]);

    setIsHidden(false);

    await vi.waitFor(() => {
      expect(renderedIndexes()).toHaveLength(VISIBLE_ITEMS + OVERSCAN);
    });
  });

  it("uses the measured size of an item passed to `measureElement`", async () => {
    render(() => <List count={3} isMeasured />);

    await vi.waitFor(() => {
      expect(sizerHeight()).toBe(`${3 * ITEM_HEIGHT * 2}px`);
    });
  });

  it("calls the `onChange` of the caller", async () => {
    const onChange = vi.fn<() => void>();
    render(() => <List onChange={onChange} />);
    await vi.waitFor(() => {
      expect(renderedIndexes()).not.toHaveLength(0);
    });
    onChange.mockClear();

    one("scroller").scrollTop = 100 * ITEM_HEIGHT;

    await vi.waitFor(() => {
      expect(onChange).toHaveBeenCalledWith();
    });
  });

  it("passes the other members of the virtualizer through", () => {
    const captured: ListVirtualizer[] = [];
    render(() => (
      <List
        onVirtualizer={(virtualizer) => {
          captured.push(virtualizer);
        }}
      />
    ));
    const [virtualizer] = captured;

    expect(virtualizer?.options.overscan).toBe(OVERSCAN);
    expect(virtualizer?.scrollElement).toBe(one("scroller"));
  });

  it("does not subscribe its caller to the options", () => {
    const [count, setCount] = createSignal(ITEM_COUNT);
    let creations = 0;
    const created: Virtualizer<Element, Element>[] = [];
    const dispose = createRoot((disposeRoot) => {
      createEffect(
        () => {
          creations += 1;
          return createVirtualizer({
            get count() {
              return count();
            },
            estimateSize: () => ITEM_HEIGHT,
            // oxlint-disable-next-line unicorn/no-null -- virtual-core takes null for "no element yet"
            getScrollElement: () => null,
          });
        },
        (virtualizer) => {
          created.push(virtualizer);
        },
      );
      return disposeRoot;
    });
    flush();

    setCount(3);
    flush();

    expect(created[0]?.getTotalSize()).toBe(3 * ITEM_HEIGHT);

    dispose();

    expect(creations).toBe(1);
  });

  it("stops observing the scroll element when its owner is disposed", async () => {
    const { unmount } = render(() => <List />);
    const scroller = one("scroller");
    const removeListener = vi.spyOn(scroller, "removeEventListener");
    await vi.waitFor(() => {
      expect(renderedIndexes()).not.toHaveLength(0);
    });

    unmount();

    expect(removeListener).toHaveBeenCalledWith("scroll", expect.any(Function));
  });
});

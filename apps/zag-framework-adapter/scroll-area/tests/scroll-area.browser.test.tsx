import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ScrollArea, useScrollArea } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

const ScrollControls = (): JSX.Element => {
  const scrollArea = useScrollArea();
  return (
    <button
      onClick={() => {
        scrollArea.scrollToEdge({ edge: "bottom", behavior: "instant" });
      }}
      type="button"
    >
      Scroll to bottom
    </button>
  );
};

const OverflowExample = (props: {
  horizontal?: boolean;
  vertical?: boolean;
}): JSX.Element => (
  <ScrollArea
    scrollFade
    style={{
      display: "flex",
      "flex-direction": "column",
      height: "120px",
      width: "200px",
    }}
  >
    <div
      style={{
        height: props.vertical === false ? "32px" : "600px",
        width: props.horizontal === true ? "600px" : "100px",
      }}
    >
      <ScrollControls />
      Long content
    </div>
  </ScrollArea>
);

const getViewport = (container: HTMLElement): HTMLElement => {
  const viewport = container.querySelector<HTMLElement>(
    '[data-slot="scroll-area-viewport"]',
  );
  if (viewport === null) {
    throw new Error("Missing scroll viewport");
  }
  return viewport;
};

describe("scroll-area", () => {
  afterEach(cleanup);

  it("makes horizontal overflow focusable and tracks its scroll boundaries", async () => {
    const screen = render(() => (
      <OverflowExample horizontal vertical={false} />
    ));
    const viewport = getViewport(screen.container);
    await vi.waitFor(() => {
      expect(viewport.dataset["overflowX"]).toBe("");
      expect(viewport.dataset["overflowY"]).toBeUndefined();
      expect(viewport.tabIndex).toBe(0);
    });
    viewport.scrollTo({ left: viewport.scrollWidth, behavior: "instant" });
    await vi.waitFor(() => {
      expect(viewport.dataset["atRight"]).toBe("");
      expect(viewport.dataset["atLeft"]).toBeUndefined();
    });
  });

  it("supports content that overflows both axes", async () => {
    const screen = render(() => <OverflowExample horizontal />);
    const viewport = getViewport(screen.container);
    await vi.waitFor(() => {
      expect(viewport.dataset["overflowX"]).toBe("");
      expect(viewport.dataset["overflowY"]).toBe("");
      expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
      expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
    });
  });

  it("makes one-axis overflow keyboard focusable", async () => {
    const screen = render(() => <OverflowExample />);
    const viewport = getViewport(screen.container);
    await vi.waitFor(() => {
      expect(viewport.dataset["overflowY"]).toBe("");
      expect(viewport.dataset["overflowX"]).toBeUndefined();
      expect(viewport.tabIndex).toBe(0);
      expect(viewport.dataset["atTop"]).toBe("");
    });
  });

  it("scrolls to the bottom through the public context hook", async () => {
    const screen = render(() => <OverflowExample />);
    const viewport = getViewport(screen.container);
    await vi.waitFor(() => {
      expect(viewport.dataset["overflowY"]).toBe("");
    });
    fireEvent.click(screen.getByRole("button", { name: "Scroll to bottom" }));
    await vi.waitFor(() => {
      expect(viewport.scrollTop).toBeGreaterThan(0);
      expect(viewport.dataset["atBottom"]).toBe("");
      expect(viewport.dataset["atTop"]).toBeUndefined();
    });
  });

  it("hands the element that scrolls to viewportRef", () => {
    const received: HTMLElement[] = [];
    const screen = render(() => (
      <ScrollArea
        viewportRef={(element) => {
          received.push(element);
        }}
      >
        Content
      </ScrollArea>
    ));

    expect(received).toStrictEqual([getViewport(screen.container)]);
  });
});

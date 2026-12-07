import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/testing-library";
import { createSignal, Show } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { createPresence, mergePartProps } from "../src/index.js";
import { settleFrames, withoutDiagnostics } from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

interface AnimatedProps {
  lazyMount?: boolean | undefined;
  onExitComplete?: (() => void) | undefined;
  open: boolean;
  unmountOnExit?: boolean | undefined;
}

const Animated = (props: AnimatedProps): JSX.Element => {
  const presence = createPresence(() => ({
    lazyMount: props.lazyMount,
    onExitComplete: props.onExitComplete,
    present: props.open,
    unmountOnExit: props.unmountOnExit,
  }));
  return (
    <Show when={presence.mounted()}>
      <div data-testid="content" {...presence.props()} />
    </Show>
  );
};

/**
 * Find the content element in one test's own render.
 *
 * @param container - The render's container.
 * @returns The content element, or `null` while it is unmounted.
 */
const contentIn = (container: HTMLElement): HTMLElement | null =>
  container.querySelector<HTMLElement>("[data-testid=content]");

describe("createPresence", () => {
  it("lazyMount keeps content out of the DOM until first shown", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("presence: lazyMount", async () => {
      const [open, setOpen] = createSignal(false);
      const { container, unmount } = render(() => (
        <Animated lazyMount open={open()} />
      ));
      await settleFrames();

      expect(contentIn(container)).toBeNull();

      setOpen(true);
      await settleFrames();

      expect(contentIn(container)?.hidden).toBe(false);
      expect(contentIn(container)?.dataset["state"]).toBe("open");

      // Shown once, so it stays mounted and hidden when closed.
      setOpen(false);
      await settleFrames();

      expect(contentIn(container)?.hidden).toBe(true);
      expect(contentIn(container)?.dataset["state"]).toBe("closed");

      unmount();
    });
  });

  it("unmountOnExit removes content once closed, with no animation", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("presence: unmountOnExit", async () => {
      const onExitComplete = vi.fn<() => void>();
      const [open, setOpen] = createSignal(true);
      const { container, unmount } = render(() => (
        <Animated onExitComplete={onExitComplete} open={open()} unmountOnExit />
      ));
      await settleFrames();

      expect(contentIn(container)).not.toBeNull();

      setOpen(false);
      await settleFrames();

      expect(contentIn(container)).toBeNull();
      expect(onExitComplete).toHaveBeenCalledOnce();

      setOpen(true);
      await settleFrames();

      expect(contentIn(container)?.hidden).toBe(false);

      unmount();
    });
  });

  it("without either option content is always mounted, hidden while closed", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("presence: always mounted", async () => {
      const [open, setOpen] = createSignal(false);
      const { container, unmount } = render(() => <Animated open={open()} />);
      await settleFrames();

      expect(contentIn(container)?.hidden).toBe(true);

      setOpen(true);
      await settleFrames();

      expect(contentIn(container)?.hidden).toBe(false);

      unmount();
    });
  });

  it("hands a ref merged with its own to the element once, however often it opens", async () => {
    expect.hasAssertions();

    // Solid's spread calls a ref again when its identity changes, so a new
    // presence ref on every publish would run the caller's ref each time.
    await withoutDiagnostics("presence: one merged ref", async () => {
      const callerRef = vi.fn<(element: HTMLElement) => void>();
      const [open, setOpen] = createSignal(false);
      const Merged = (): JSX.Element => {
        const presence = createPresence(() => ({ present: open() }));
        return (
          <Show when={presence.mounted()}>
            <div
              data-testid="content"
              {...mergePartProps<{ ref: (element: HTMLElement) => void }>(
                { ref: callerRef },
                presence.props(),
              )}
            />
          </Show>
        );
      };
      const { container, unmount } = render(() => <Merged />);
      await settleFrames();

      // Each round waits for the last: the machine must settle in between.
      const openAndClose = async (): Promise<void> => {
        setOpen(true);
        await settleFrames();
        setOpen(false);
        await settleFrames();
      };
      await openAndClose();
      await openAndClose();
      await openAndClose();

      expect(contentIn(container)).not.toBeNull();
      expect(callerRef).toHaveBeenCalledOnce();

      unmount();
    });
  });
});

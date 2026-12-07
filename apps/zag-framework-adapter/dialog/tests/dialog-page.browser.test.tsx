/**
 * What a modal dialog does to the rest of the page, and that it undoes it:
 * focus kept inside, the page hidden from assistive technology and locked
 * against scrolling, then all of it released on close, on unmount while
 * open, and after an exit animation. Ported from the 12-05 Playwright specs
 * `dialog`, `dialog-unmount` and `presence`.
 */
import { cleanup, render, screen } from "@solidjs/testing-library";
import { createSignal, Show } from "solid-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "../src/index.js";

vi.setConfig({ testTimeout: 10_000 });

// The package ships no stylesheet, so no part animates unless a test says so.
// Only content marked `data-animated` fades out here.
const EXIT_ANIMATION = `
  @keyframes test-fade-out { from { opacity: 1; } to { opacity: 0; } }
  [data-animated][data-state="closed"] { animation: test-fade-out 300ms; }
`;

interface PageState {
  ariaHidden: number;
  bodyStyle: string;
  htmlStyle: string;
  inert: number;
  scrollLocked: boolean;
}

/**
 * What a modal changes on the rest of the page.
 *
 * @returns The page's styles, hidden and inert elements, and scroll lock.
 */
const pageState = (): PageState => ({
  ariaHidden: document.querySelectorAll('[aria-hidden="true"]').length,
  bodyStyle: document.body.getAttribute("style") ?? "",
  htmlStyle: document.documentElement.getAttribute("style") ?? "",
  inert: document.querySelectorAll("[inert]").length,
  scrollLocked: "scrollLock" in document.body.dataset,
});

/**
 * Whether focus is inside the open dialog.
 *
 * @returns True when the focused element is in the dialog.
 */
const focusInDialog = (): boolean =>
  screen.getByRole("dialog").contains(document.activeElement);

/**
 * Open the dialog from its trigger and wait until it has taken focus.
 *
 * @param trigger - The trigger.
 * @returns A promise that resolves once the dialog is open.
 */
const openFrom = async (trigger: HTMLElement): Promise<void> => {
  trigger.click();
  await vi.waitFor(() => {
    expect(focusInDialog()).toBe(true);
  });
};

/**
 * Close the dialog with Escape and wait until it has left the DOM.
 *
 * @returns A promise that resolves once the dialog is gone.
 */
const escape = async (): Promise<void> => {
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
};

/**
 * Open and close the dialog `times` times.
 *
 * @param trigger - The trigger.
 * @param times - How many round trips.
 * @returns A promise that resolves once the last one has closed.
 */
const roundTrips = async (
  trigger: HTMLElement,
  times: number,
): Promise<void> => {
  for (let index = 0; index < times; index += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each round trip must finish before the next starts
    await openFrom(trigger);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await escape();
  }
};

/**
 * Press Tab, or Shift+Tab, `times` times, and record whether focus stayed in
 * the dialog after each.
 *
 * @param times - How many presses.
 * @param shift - Whether to hold Shift.
 * @returns One flag per press.
 */
const tabsStayInside = async (
  times: number,
  shift: boolean,
): Promise<boolean[]> => {
  const inside: boolean[] = [];
  for (let index = 0; index < times; index += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one key at a time, as a person types
    await userEvent.tab({ shift });
    inside.push(focusInDialog());
  }
  return inside;
};

describe("what a modal dialog does to the page", () => {
  beforeAll(() => {
    const style = document.createElement("style");
    style.textContent = EXIT_ANIMATION;
    document.head.append(style);
  });

  afterEach(cleanup);

  it("keeps Tab and Shift+Tab inside while open", async () => {
    render(() => (
      <>
        <button type="button">Before</button>
        <Dialog>
          <DialogTrigger>Edit</DialogTrigger>
          <DialogContent>
            <DialogHeader title="Edit profile" />
            <input aria-label="Name" />
            <DialogFooter>
              <DialogClose>Done</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <button type="button">After</button>
      </>
    ));
    await openFrom(screen.getByRole("button", { name: "Edit" }));

    const allInside = [true, true, true, true, true];

    await expect(tabsStayInside(5, false)).resolves.toStrictEqual(allInside);
    await expect(tabsStayInside(5, true)).resolves.toStrictEqual(allInside);
  });

  it("can be reopened many times and releases the page each time", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent>
          <DialogHeader title="Edit profile" />
        </DialogContent>
      </Dialog>
    ));
    const before = pageState();
    const trigger = screen.getByRole("button", { name: "Edit" });
    await openFrom(trigger);

    // The guard bites: an open modal does change the page.
    expect(pageState().scrollLocked).toBe(true);

    await escape();
    await roundTrips(trigger, 7);

    await vi.waitFor(() => {
      expect(pageState()).toStrictEqual(before);
    });

    expect(document.activeElement).toBe(trigger);
  });

  it("releases the page when unmounted while open", async () => {
    const [mounted, setMounted] = createSignal(true);
    render(() => (
      <>
        <button type="button">Outside</button>
        <Show when={mounted()}>
          <Dialog>
            <DialogTrigger>Edit</DialogTrigger>
            <DialogContent>
              <DialogHeader title="Edit profile" />
            </DialogContent>
          </Dialog>
        </Show>
      </>
    ));
    const before = pageState();
    await openFrom(screen.getByRole("button", { name: "Edit" }));

    expect(pageState()).not.toStrictEqual(before);

    // The component goes with the dialog still open: the machine never sees
    // a close event.
    setMounted(false);
    await vi.waitFor(() => {
      expect(pageState()).toStrictEqual(before);
    });
    const outside = screen.getByRole("button", { name: "Outside" });
    await userEvent.click(outside);

    expect(document.activeElement).toBe(outside);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays mounted through its exit animation, then returns focus", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger>Read the terms</DialogTrigger>
        <DialogContent data-animated="">
          <DialogHeader title="Terms" />
        </DialogContent>
      </Dialog>
    ));
    const trigger = screen.getByRole("button", { name: "Read the terms" });
    await openFrom(trigger);
    const box = screen.getByRole("dialog", { name: "Terms" });
    await userEvent.keyboard("{Escape}");

    // Closed, but still in the DOM while it fades out.
    await vi.waitFor(() => {
      expect(box.dataset["state"]).toBe("closed");
    });

    expect(box.isConnected).toBe(true);

    await vi.waitFor(() => {
      expect(box.isConnected).toBe(false);
    });

    expect(document.activeElement).toBe(trigger);
  });
});

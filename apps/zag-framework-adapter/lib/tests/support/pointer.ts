/// <reference types="@vitest/browser-playwright" />
/**
 * Real pointer input for browser tests, after nov-14's `test-pointer`. A
 * synthetic `PointerEvent` is not trusted, so the browser refuses it pointer
 * capture and a slider drag stops at once. These send mouse input through the
 * Chrome DevTools Protocol, which the browser treats as a person's.
 *
 * Chromium under the Playwright provider only.
 */
import { cdp } from "vitest/browser";

/** A position in the test's frame, in px. */
interface Point {
  x: number;
  y: number;
}

/** A press that is being held. */
interface HeldPointer {
  /** Move to a point in the frame, in `steps` moves, as a hand would. */
  moveTo: (to: Point, steps?: number) => Promise<void>;
  /** Let go of the button where the pointer is. */
  release: () => Promise<void>;
}

type MouseEventType = "mouseMoved" | "mousePressed" | "mouseReleased";

const DEFAULT_STEPS = 5;
const LEFT_BUTTON = 1;

/**
 * Where the test's frame sits in the page. The tests run in an iframe, and
 * the protocol takes positions in the page around it.
 *
 * @returns The frame's top left corner.
 */
const frameOrigin = (): Point => {
  const frame = globalThis.frameElement?.getBoundingClientRect();
  return { x: frame?.left ?? 0, y: frame?.top ?? 0 };
};

/**
 * Send one mouse event.
 *
 * @param type - What the mouse did.
 * @param point - Where, in the test's frame.
 * @param pressed - Whether the left button is down during it.
 * @returns A promise that resolves once the browser has taken it.
 */
const sendMouse = async (
  type: MouseEventType,
  point: Point,
  pressed: boolean,
): Promise<void> => {
  const origin = frameOrigin();
  await cdp().send("Input.dispatchMouseEvent", {
    button: type === "mouseMoved" && !pressed ? "none" : "left",
    buttons: pressed ? LEFT_BUTTON : 0,
    clickCount: type === "mouseMoved" ? 0 : 1,
    type,
    x: origin.x + point.x,
    y: origin.y + point.y,
  });
};

/**
 * The centre of an element, in the test's frame.
 *
 * @param element - The element.
 * @returns Its centre.
 */
const centreOf = (element: Element): Point => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/**
 * Move the pointer onto the centre of an element and press the left button.
 *
 * @param element - What to press.
 * @returns The held press, to move and release.
 */
const pressAndHold = async (element: Element): Promise<HeldPointer> => {
  const point = centreOf(element);
  await sendMouse("mouseMoved", point, false);
  await sendMouse("mousePressed", point, true);
  return {
    moveTo: async (to, steps = DEFAULT_STEPS) => {
      const from = { ...point };
      for (let step = 1; step <= steps; step += 1) {
        point.x = from.x + ((to.x - from.x) * step) / steps;
        point.y = from.y + ((to.y - from.y) * step) / steps;
        // oxlint-disable-next-line no-await-in-loop -- one move at a time, in order, as a hand moves
        await sendMouse("mouseMoved", point, true);
      }
    },
    release: async () => {
      await sendMouse("mouseReleased", point, false);
    },
  };
};

/**
 * Move the pointer with no button down.
 *
 * @param to - Where, in the test's frame.
 * @returns A promise that resolves once the browser has taken it.
 */
const hoverAt = async (to: Point): Promise<void> => {
  await sendMouse("mouseMoved", to, false);
};

export { hoverAt, pressAndHold };
export type { HeldPointer, Point };

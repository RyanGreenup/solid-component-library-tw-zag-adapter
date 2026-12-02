import type { Accessor } from "solid-js";

import { createSignal, onSettled } from "solid-js";

const MOBILE_BREAKPOINT = 768;

/**
 * Whether the viewport is narrower than the `md` breakpoint, where the
 * sidebar becomes a sheet.
 *
 * @returns An accessor that follows the viewport. False until mounted.
 */
const useIsMobile = (): Accessor<boolean> => {
  const [isMobile, setIsMobile] = createSignal(false);
  onSettled(() => {
    const query = globalThis.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT - 1}px)`,
    );
    const update = (): void => {
      setIsMobile(globalThis.innerWidth < MOBILE_BREAKPOINT);
    };
    query.addEventListener("change", update);
    update();
    return () => {
      query.removeEventListener("change", update);
    };
  });
  return isMobile;
};

export { useIsMobile };

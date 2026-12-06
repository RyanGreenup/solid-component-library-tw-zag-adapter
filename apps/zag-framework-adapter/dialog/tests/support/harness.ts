/**
 * Test helpers. These three are copies of the ones in the adapter library's
 * `tests/support/harness.ts`. Two packages do not justify a shared testing
 * entry point; when a third component package needs them, give the library a
 * `./testing` export and delete this file.
 */
import type { DiagnosticCode } from "@solidjs/diagnostics";

import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { setTimeout as delay } from "node:timers/promises";
import { flush } from "solid-js";

// Not failures of the code under test: both depend on how fast the machine
// running the tests is.
const TIMING_DEPENDENT: DiagnosticCode[] = ["HOT_SCOPE_TIME", "FALLBACK_FLASH"];

/**
 * Let a machine finish what it started, then apply Solid's batched updates.
 *
 * @returns A promise that resolves once both have settled.
 */
const settle = async (): Promise<void> => {
  flush();
  await delay(0);
  flush();
};

/**
 * Wait for the next animation frame.
 *
 * @returns A promise that resolves when the frame runs.
 */
const nextFrame = async (): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- requestAnimationFrame has no promise form
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

/**
 * `settle()`, then two animation frames, then `settle()` again. The dialog
 * finishes on a frame, not a microtask: it hides the rest of the page, moves
 * focus and registers its dismiss layer that way. Use this after anything that
 * opens or closes it.
 *
 * @returns A promise that resolves once the frames have run.
 */
const settleFrames = async (): Promise<void> => {
  await settle();
  await nextFrame();
  await nextFrame();
  await settle();
};

/**
 * Run a scenario and fail it on any Solid dev diagnostic.
 *
 * @param scenario - The scenario's name, for the report.
 * @param run - The scenario.
 * @returns A promise that rejects if the scenario, or the guard, fails.
 */
const withoutDiagnostics = async (
  scenario: string,
  run: () => Promise<void>,
): Promise<void> => {
  const { artifact } = await captureArtifact(run, { scenario });
  expectNoDiagnostics(artifact, { allow: TIMING_DEPENDENT });
};

export { settleFrames, withoutDiagnostics };

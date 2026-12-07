/**
 * Controlled state that is async: an accordion whose value is loaded under
 * `<Loading>`, written optimistically through an action, reverted when the
 * save fails, and re-read without rebuilding the machine.
 */
import { render, screen } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import type {
  PanelServer,
  ServerAccordionControls,
} from "./fixtures/server-accordion.js";
import type { Deferred, Pending } from "./support/harness.js";

import {
  DefaultsAccordion,
  ServerAccordion,
} from "./fixtures/server-accordion.js";
import {
  deferred,
  pending,
  press,
  settle,
  withoutDiagnostics,
} from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

interface ManualServer {
  loads: Deferred<string[]>[];
  saves: { call: Pending; next: string[] }[];
  server: PanelServer;
}

interface Mounted extends ManualServer {
  controls: () => ServerAccordionControls | undefined;
  unmount: () => void;
}

// "Saving..." is an optimistic flag, written true in the action and reverted
// when the action settles. Solid reports every revert; this one is the
// documented way to show that something is in progress.
const SAVING_FLAG_REVERTS = "OPTIMISTIC_REVERTED";

/**
 * A server whose every call waits for the test. `loads[n]` and `saves[n]` are
 * the n-th calls, in order.
 *
 * @returns The server and its calls so far.
 */
const manualServer = (): ManualServer => {
  const loads: ManualServer["loads"] = [];
  const saves: ManualServer["saves"] = [];
  const server: PanelServer = {
    load: () => {
      const call = deferred<string[]>();
      loads.push(call);
      return call.promise;
    },
    save: async (next) => {
      const call = pending();
      saves.push({ call, next });
      await call.promise;
    },
  };
  return { loads, saves, server };
};

/**
 * Whether a trigger is open.
 *
 * @param name - The panel's title.
 * @returns The trigger's `aria-expanded`.
 */
const expanded = (name: string): string | null =>
  screen.getByRole("button", { name }).getAttribute("aria-expanded");

/**
 * The status line's text.
 *
 * @returns What it says.
 */
const status = (): string | null => screen.getByRole("status").textContent;

/**
 * Render a `ServerAccordion` on a manual server and load `initial`.
 *
 * @param initial - The open panels the first load returns.
 * @returns The server's calls, the controls and `unmount`.
 */
const mountLoaded = async (initial: string[]): Promise<Mounted> => {
  const backend = manualServer();
  const holder: { controls?: ServerAccordionControls } = {};
  const { unmount } = render(() => (
    <ServerAccordion
      controls={(controls) => {
        holder.controls = controls;
      }}
      server={backend.server}
    />
  ));
  await settle();
  backend.loads[0]?.resolve(initial);
  await settle();
  return { ...backend, controls: () => holder.controls, unmount };
};

describe("server accordion", () => {
  it("shows the boundary fallback, then the loaded value", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("server accordion: load", async () => {
      const { loads, server } = manualServer();
      const { unmount } = render(() => <ServerAccordion server={server} />);
      await settle();

      expect(screen.queryByText("Loading panels...")).not.toBeNull();
      expect(screen.queryByRole("button", { name: "Saved panel" })).toBeNull();

      loads[0]?.resolve(["what"]);
      await settle();

      expect(screen.queryByText("Loading panels...")).toBeNull();
      expect([
        expanded("Saved panel"),
        expanded("Another panel"),
      ]).toStrictEqual(["true", "false"]);

      unmount();
    });
  });

  it("shows a click optimistically and keeps it once saved", async () => {
    expect.hasAssertions();

    await withoutDiagnostics(
      "server accordion: save",
      async () => {
        const { loads, saves, unmount } = await mountLoaded(["what"]);
        await press(screen.getByRole("button", { name: "Another panel" }));

        // Open before the server has answered.
        expect([
          expanded("Another panel"),
          expanded("Saved panel"),
          status(),
        ]).toStrictEqual(["true", "false", "Saving..."]);
        expect(saves.map((entry) => entry.next)).toStrictEqual([["other"]]);

        saves[0]?.call.resolve();
        await settle();

        // The save re-reads the server; the click stays shown meanwhile.
        expect([loads.length, expanded("Another panel")]).toStrictEqual([
          2,
          "true",
        ]);

        loads[1]?.resolve(["other"]);
        await settle();

        expect([
          status(),
          expanded("Another panel"),
          expanded("Saved panel"),
        ]).toStrictEqual(["Saved", "true", "false"]);

        unmount();
      },
      [SAVING_FLAG_REVERTS],
    );
  });

  it("reverts when the server rejects the change", async () => {
    expect.hasAssertions();

    // The panel reverting is the behaviour under test, and Solid reports it
    // under the same code as the flag.
    await withoutDiagnostics(
      "server accordion: reject",
      async () => {
        const { loads, saves, unmount } = await mountLoaded(["what"]);
        await press(screen.getByRole("button", { name: "Locked panel" }));

        expect([expanded("Locked panel"), status()]).toStrictEqual([
          "true",
          "Saving...",
        ]);

        saves[0]?.call.reject(new Error("That panel is locked"));
        await settle();
        loads[1]?.resolve(["what"]);
        await settle();

        expect([
          status(),
          expanded("Locked panel"),
          expanded("Saved panel"),
        ]).toStrictEqual(["That panel is locked", "false", "true"]);

        unmount();
      },
      [SAVING_FLAG_REVERTS],
    );
  });

  it("keeps focus and keeps working when the server value refetches", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("server accordion: refetch", async () => {
      const { controls, loads, unmount } = await mountLoaded(["what"]);
      const saved = screen.getByRole("button", { name: "Saved panel" });
      saved.focus();
      await settle();
      // Another device changed the value; the page re-reads it.
      controls()?.reload();
      await settle();

      expect([status(), saved.getAttribute("aria-expanded")]).toStrictEqual([
        "Refreshing...",
        "true",
      ]);

      loads[1]?.resolve(["other"]);
      await settle();

      expect([
        status(),
        expanded("Another panel"),
        saved.getAttribute("aria-expanded"),
      ]).toStrictEqual(["Saved", "true", "false"]);
      // Same element (no remount), still focused, and the machine still marks
      // it: focus tracking is machine state.
      expect([
        screen.getByRole("button", { name: "Saved panel" }) === saved,
        document.activeElement === saved,
        "focus" in saved.dataset,
      ]).toStrictEqual([true, true, true]);

      await press(saved);

      expect(saved.getAttribute("aria-expanded")).toBe("true");

      unmount();
    });
  });
});

describe("defaults accordion", () => {
  it("shows the boundary fallback, then the value from a plain async memo", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("defaults accordion: load", async () => {
      const load = deferred<string[]>();
      const { unmount } = render(() => (
        <DefaultsAccordion load={() => load.promise} />
      ));
      await settle();

      expect(screen.queryByText("Loading defaults...")).not.toBeNull();

      load.resolve(["other"]);
      await settle();

      expect(screen.queryByText("Loading defaults...")).toBeNull();
      expect([
        expanded("Second default"),
        expanded("First default"),
      ]).toStrictEqual(["true", "false"]);

      unmount();
    });
  });
});

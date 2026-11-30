/**
 * The dialog's controlled state round trip, and its exit from the DOM.
 *
 * Focus trapping, outside clicks and scroll lock need a real browser, which
 * this package does not have yet.
 */
import { fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { Dialog } from "../src/index.js";
import { settleFrames, withoutDiagnostics } from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

// The content renders in a <Portal> on document.body, outside the container.
// Each test names its own dialog, so a dialog another test left behind cannot
// be mistaken for it.
const body = within(document.body);

describe("dialog, controlled", () => {
  it("opens from parent state and reports closing back to it", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("dialog: controlled", async () => {
      const [open, setOpen] = createSignal(false);
      const onOpenChange = vi.fn<(next: boolean) => void>((next) => {
        setOpen(next);
      });
      const view = render(() => (
        <Dialog
          onOpenChange={onOpenChange}
          open={open()}
          title="Controlled dialog"
          trigger="Open controlled dialog"
        />
      ));
      await settleFrames();

      expect(
        body.queryByRole("dialog", { name: "Controlled dialog" }),
      ).toBeNull();

      setOpen(true);
      await settleFrames();
      // Escape asks to close; the parent accepts.
      fireEvent.keyDown(
        body.getByRole("dialog", { name: "Controlled dialog" }),
        { key: "Escape" },
      );
      await settleFrames();

      expect(onOpenChange.mock.calls).toStrictEqual([[false]]);
      expect(
        body.queryByRole("dialog", { name: "Controlled dialog" }),
      ).toBeNull();

      fireEvent.click(
        view.getByRole("button", { name: "Open controlled dialog" }),
      );
      await settleFrames();

      expect(onOpenChange.mock.calls).toStrictEqual([[false], [true]]);
      expect(
        body.queryByRole("dialog", { name: "Controlled dialog" }),
      ).not.toBeNull();

      view.unmount();
      await settleFrames();
    });
  });

  it("stays open when the parent rejects the close", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("dialog: controlled, rejecting", async () => {
      const onOpenChange = vi.fn<(next: boolean) => void>();
      const view = render(() => (
        <Dialog
          onOpenChange={onOpenChange}
          open
          title="Rejecting dialog"
          trigger="Open rejecting dialog"
        />
      ));
      await settleFrames();
      fireEvent.keyDown(
        body.getByRole("dialog", { name: "Rejecting dialog" }),
        {
          key: "Escape",
        },
      );
      await settleFrames();

      // Asked to close, the parent said nothing: it stays open.
      expect(onOpenChange.mock.calls).toStrictEqual([[false]]);
      expect(
        body.queryByRole("dialog", { name: "Rejecting dialog" }),
      ).not.toBeNull();

      view.unmount();
      await settleFrames();

      expect(body.queryAllByRole("dialog")).toHaveLength(0);
    });
  });
});

describe("dialog, unmounted while open", () => {
  it("takes its portal content with it", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("dialog: unmounted while open", async () => {
      const view = render(() => (
        <Dialog defaultOpen title="Leaving dialog" trigger="Open leaving" />
      ));
      await settleFrames();

      expect(
        body.queryByRole("dialog", { name: "Leaving dialog" }),
      ).not.toBeNull();

      view.unmount();
      await settleFrames();

      expect(body.queryAllByRole("dialog")).toHaveLength(0);
    });
  });
});

describe("dialog, uncontrolled", () => {
  it("opens from its trigger and closes from its close button", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("dialog: uncontrolled", async () => {
      const view = render(() => (
        <Dialog description="Details" title="Own dialog" trigger="Open own" />
      ));
      await settleFrames();

      expect(body.queryByRole("dialog", { name: "Own dialog" })).toBeNull();

      fireEvent.click(view.getByRole("button", { name: "Open own" }));
      await settleFrames();
      const dialog = body.getByRole("dialog", { name: "Own dialog" });

      expect(dialog.dataset["state"]).toBe("open");
      expect(within(dialog).queryByText("Details")).not.toBeNull();

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
      await settleFrames();

      expect(body.queryByRole("dialog", { name: "Own dialog" })).toBeNull();

      view.unmount();
    });
  });
});

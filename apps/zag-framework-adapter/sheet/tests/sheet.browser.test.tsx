import { cleanup, render, screen } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Sheet, SheetContent, SheetHeader } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("sheet", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens on its side, is named by its header and closes from its button", async () => {
    const [open, setOpen] = createSignal(false);
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(() => (
      <Sheet
        onOpenChange={(details) => {
          onOpenChange(details.open);
          setOpen(details.open);
        }}
        open={open()}
      >
        <SheetContent side="left">
          <SheetHeader description="Pick a page." title="Navigation" />
          <p>Pages</p>
        </SheetContent>
      </Sheet>
    ));

    expect(screen.queryByRole("dialog")).toBeNull();

    setOpen(true);
    const sheet = await screen.findByRole("dialog", { name: "Navigation" });

    expect({
      side: sheet.dataset["side"],
      slot: sheet.dataset["slot"],
    }).toStrictEqual({ side: "left", slot: "sheet-content" });
    expect(document.querySelector("[data-slot=sheet-overlay]")).not.toBeNull();

    screen.getByRole("button", { name: "Close" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(onOpenChange.mock.calls).toStrictEqual([[false]]);
  });

  it("defaults to the right edge and can leave the close button out", async () => {
    render(() => (
      <Sheet defaultOpen>
        <SheetContent showCloseButton={false}>
          <SheetHeader title="Details" />
        </SheetContent>
      </Sheet>
    ));
    const sheet = await screen.findByRole("dialog", { name: "Details" });

    expect(sheet.dataset["side"]).toBe("right");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });
});

import { cleanup, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Tooltip, TooltipContent, TooltipTrigger } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

const delay = async (ms: number): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- setTimeout has no promise form in a browser
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

describe("tooltip", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows on focus, describes its trigger and closes on blur", async () => {
    const changes: string[] = [];
    render(() => (
      <Tooltip
        onOpenChange={(details) => {
          changes.push(`${details.open}:${String(details.reason)}`);
        }}
      >
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the file</TooltipContent>
      </Tooltip>
    ));
    const trigger = screen.getByRole("button", { name: "Save" });

    expect(screen.queryByRole("tooltip")).toBeNull();

    // Focus from the keyboard: a pointer focus does not open a tooltip.
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    trigger.focus();
    const tip = await screen.findByRole("tooltip");

    expect(tip.textContent).toBe("Save the file");
    expect(tip.dataset["slot"]).toBe("tooltip-content");
    expect(trigger.getAttribute("aria-describedby")).toBe(tip.id);

    // The browser's own pointer may rest on the button and open the tooltip
    // again, so read what the machine reported and not the DOM.
    trigger.blur();

    await vi.waitFor(() => {
      expect(changes.slice(0, 2)).toStrictEqual([
        "true:trigger-focus",
        "false:trigger-blur",
      ]);
    });
  });

  it("stays closed while disabled", async () => {
    render(() => (
      <Tooltip disabled>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save the file</TooltipContent>
      </Tooltip>
    ));
    const trigger = screen.getByRole("button", { name: "Save" });
    trigger.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
    );
    // Long enough for a tooltip that was going to open to have done so.
    await delay(100);

    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("renders the trigger as the caller's element, with its handlers", async () => {
    const onPointerMove = vi.fn<() => void>();
    render(() => (
      <Tooltip ids={{ trigger: "docs-link" }} openDelay={0}>
        <TooltipTrigger
          onPointerMove={onPointerMove}
          render={(trigger) => (
            // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a button's shared props, on a link
            <a {...(trigger() as object)} href="#docs">
              Docs
            </a>
          )}
        />
        <TooltipContent>Read the docs</TooltipContent>
      </Tooltip>
    ));
    const link = screen.getByRole("link", { name: "Docs" });

    expect(link.id).toBe("docs-link");

    link.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
    );
    await screen.findByRole("tooltip");

    expect(onPointerMove).toHaveBeenCalledOnce();
  });
});

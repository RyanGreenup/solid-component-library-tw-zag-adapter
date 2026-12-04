/**
 * The popover in Chromium, ported from nov-14's `ui-popover` tests: lazy
 * content with a name and a description, the close parts, a nonmodal popover
 * and Escape.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/**
 * A full popover box: arrow, header, body, footer and close button.
 *
 * @returns The content.
 */
const Settings = (): JSX.Element => (
  <PopoverContent showCloseButton>
    <PopoverArrow />
    <PopoverHeader
      description="Choose how updates arrive."
      title="Notifications"
    />
    <PopoverBody>Daily digest</PopoverBody>
    <PopoverFooter>
      <PopoverClose>Save</PopoverClose>
    </PopoverFooter>
  </PopoverContent>
);

describe("popover", () => {
  afterEach(cleanup);

  it("opens lazy content with a name and description, then closes", async () => {
    render(() => (
      <Popover>
        <PopoverTrigger>Settings</PopoverTrigger>
        <Settings />
      </Popover>
    ));
    const trigger = screen.getByRole("button", { name: "Settings" });

    expect(screen.queryByRole("dialog")).toBeNull();

    trigger.click();
    await vi.waitFor(() => {
      const content = screen.getByRole("dialog", { name: "Notifications" });

      expect({
        controls: trigger.getAttribute("aria-controls"),
        description: content.getAttribute("aria-describedby"),
      }).toStrictEqual({
        controls: content.id,
        description: screen.getByText("Choose how updates arrive.").id,
      });
    });
    screen.getByRole("button", { name: "Save" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    trigger.click();
    await vi.waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: "Notifications" }),
      ).toBeDefined();
    });
  });

  it("dismisses with the optional icon button", async () => {
    render(() => (
      <Popover>
        <PopoverTrigger>Settings</PopoverTrigger>
        <Settings />
      </Popover>
    ));
    screen.getByRole("button", { name: "Settings" }).click();
    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Close" })).toBeDefined();
    });
    screen.getByRole("button", { name: "Close" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("supports a nonmodal popover and Escape dismissal", async () => {
    render(() => (
      <Popover modal={false}>
        <PopoverTrigger>Settings</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>Quick settings</PopoverHeader>
        </PopoverContent>
      </Popover>
    ));
    const trigger = screen.getByRole("button", { name: "Settings" });
    trigger.focus();
    trigger.click();
    await vi.waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: "Quick settings" }),
      ).toBeDefined();
    });
    fireEvent.keyDown(document, { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});

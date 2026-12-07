import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush, onCleanup } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "../src/index.js";
import "./test.css";

vi.setConfig({ testTimeout: 5000 });

describe("button", () => {
  afterEach(cleanup);

  it("renders an idle button with the default variant and size", () => {
    const screen = render(() => <Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });

    expect(button.getAttribute("type")).toBe("button");
    expect(button.dataset["state"]).toBe("idle");
    expect(button.dataset["variant"]).toBe("default");
    expect(button.dataset["size"]).toBe("md");
  });

  it("disables the button and shows a spinner while loading", () => {
    const screen = render(() => <Button isLoading>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });

    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.dataset["state"]).toBe("loading");
    expect(
      button
        .querySelector('[data-slot="spinner"]')
        ?.closest('[aria-hidden="true"]'),
    ).not.toBeNull();
  });

  it("fires onClick when pressed", () => {
    const onClick = vi.fn<() => void>();
    const screen = render(() => <Button onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it.each([
    { name: "disabled", props: { disabled: true } },
    { name: "loading", props: { isLoading: true } },
  ])("does not fire onClick while $name", (row) => {
    const onClick = vi.fn<() => void>();
    const screen = render(() => (
      <Button {...row.props} onClick={onClick}>
        Save
      </Button>
    ));
    const button = screen.getByRole("button", { name: "Save" });

    expect(button.hasAttribute("disabled")).toBe(true);

    // A native click on a disabled button is dropped by the browser.
    button.click();

    expect(onClick).not.toHaveBeenCalled();
  });

  it("mounts its children once and keeps them across loading changes", async () => {
    const mounted = vi.fn<() => void>();
    const unmounted = vi.fn<() => void>();
    const Label = (): JSX.Element => {
      mounted();
      onCleanup(unmounted);
      return <span id="save-label">Save</span>;
    };
    const [isLoading, setIsLoading] = createSignal(false);
    const screen = render(() => (
      <Button isLoading={isLoading()}>
        <Label />
      </Button>
    ));
    const button = screen.getByRole("button", { name: "Save" });
    const label = screen.getByText("Save");

    setIsLoading(true);
    await vi.waitFor(() => {
      expect(button.dataset["state"]).toBe("loading");
    });

    // One copy, still named for assistive technology while it is not painted.
    expect({
      copies: document.querySelectorAll("#save-label").length,
      named: screen.getByRole("button", { name: "Save" }) === button,
      sameNode: screen.getByText("Save") === label,
    }).toStrictEqual({ copies: 1, named: true, sameNode: true });

    setIsLoading(false);
    await vi.waitFor(() => {
      expect(button.dataset["state"]).toBe("idle");
    });

    expect(label.parentElement).toBe(button);
    expect(mounted).toHaveBeenCalledOnce();
    expect(unmounted).not.toHaveBeenCalled();
  });

  it("keeps its width when it starts loading", async () => {
    const [isLoading, setIsLoading] = createSignal(false);
    const screen = render(() => (
      <Button isLoading={isLoading()}>
        <span>Save</span>
        <span>changes</span>
      </Button>
    ));
    const button = screen.getByRole("button");
    const idleWidth = button.getBoundingClientRect().width;

    expect(idleWidth).toBeGreaterThan(0);

    setIsLoading(true);
    await vi.waitFor(() => {
      expect(button.dataset["state"]).toBe("loading");
    });

    expect(button.getBoundingClientRect().width).toBe(idleWidth);
  });

  it("uses an explicit type instead of the button default", () => {
    const screen = render(() => <Button type="submit">Send</Button>);

    expect(
      screen.getByRole("button", { name: "Send" }).getAttribute("type"),
    ).toBe("submit");
  });

  it("keeps the data-button marker when a caller replaces data-slot", () => {
    const screen = render(() => (
      <Button data-slot="dialog-trigger">Open</Button>
    ));
    const button = screen.getByRole("button", { name: "Open" });

    expect(button.dataset["slot"]).toBe("dialog-trigger");
    expect(button.dataset["button"]).toBe("");
  });

  it("shows loading over a trigger's data-state, and that state otherwise", () => {
    const [loading, setLoading] = createSignal(true);
    const screen = render(() => (
      // What a dialog or popover trigger's props carry when spread on a Button.
      <Button data-state="closed" isLoading={loading()}>
        Save
      </Button>
    ));
    const button = screen.getByRole("button", { name: "Save" });

    expect(button.dataset["state"]).toBe("loading");
    expect(button.hasAttribute("disabled")).toBe(true);

    setLoading(false);
    flush();

    expect(button.dataset["state"]).toBe("closed");
    expect(button.hasAttribute("disabled")).toBe(false);
  });

  it("is idle when nothing gives it a state", () => {
    const screen = render(() => <Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" }).dataset["state"]).toBe(
      "idle",
    );
  });
});

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Badge } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("badge", () => {
  afterEach(cleanup);

  it("updates size, pill and semantic status styles reactively", () => {
    const screen = render(() => {
      const [pill, setPill] = createSignal(false);
      const [size, setSize] = createSignal<"sm" | "lg">("sm");
      const [variant, setVariant] = createSignal<"warning" | "success">(
        "warning",
      );
      return (
        <>
          <button
            onClick={() => {
              setPill(true);
              setSize("lg");
              setVariant("success");
            }}
            type="button"
          >
            Publish
          </button>
          <Badge pill={pill()} size={size()} variant={variant()}>
            Status
          </Badge>
        </>
      );
    });
    const badge = screen.getByText("Status");

    expect([badge.dataset["variant"], badge.dataset["size"]]).toStrictEqual([
      "warning",
      "sm",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    flush();

    expect([
      badge.dataset["variant"],
      badge.dataset["size"],
      badge.dataset["pill"],
    ]).toStrictEqual(["success", "lg", "true"]);
    expect(badge.classList.contains("bg-success/10")).toBe(true);
    expect(badge.classList.contains("rounded-full")).toBe(true);
  });

  it("composes with a consumer link without an extra wrapper", () => {
    const screen = render(() => (
      <Badge
        render={(props) => (
          <a {...props()} href="#details">
            Details
          </a>
        )}
      />
    ));
    const link = screen.getByRole("link", { name: "Details" });

    expect(link.dataset["slot"]).toBe("badge");
    expect(link.getAttribute("href")).toBe("#details");
    expect(
      screen.container.querySelectorAll('[data-slot="badge"]'),
    ).toHaveLength(1);
  });
});

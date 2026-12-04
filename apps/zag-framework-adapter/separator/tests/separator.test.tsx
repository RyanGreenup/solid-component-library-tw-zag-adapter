import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import { Separator } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("separator", () => {
  it("is horizontal by default", () => {
    const screen = render(() => <Separator class="custom" />);
    const separator = screen.getByRole("separator");

    expect(separator.getAttribute("aria-orientation")).toBe("horizontal");
    expect(separator.classList.contains("h-px")).toBe(true);
    expect(separator.classList.contains("custom")).toBe(true);
  });

  it("can be vertical", () => {
    const screen = render(() => <Separator orientation="vertical" />);
    const separator = screen.getByRole("separator");

    expect(separator.getAttribute("aria-orientation")).toBe("vertical");
    expect(separator.classList.contains("w-px")).toBe(true);
  });
});

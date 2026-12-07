import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Input } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("input", () => {
  afterEach(cleanup);

  it("renders a medium text input by default", () => {
    const screen = render(() => <Input placeholder="Name" />);
    const input = screen.getByPlaceholderText("Name");

    expect(input.getAttribute("type")).toBe("text");
    expect(input.dataset["slot"]).toBe("input");
    expect(input.dataset["size"]).toBe("md");
    expect(input.classList.contains("h-8")).toBe(true);
  });

  it("applies the size, the type and a custom class", () => {
    const screen = render(() => (
      <Input class="custom" placeholder="Email" size="lg" type="email" />
    ));
    const input = screen.getByPlaceholderText("Email");

    expect(input.getAttribute("type")).toBe("email");
    expect(input.dataset["size"]).toBe("lg");
    expect([
      input.classList.contains("h-9"),
      input.classList.contains("h-8"),
      input.classList.contains("custom"),
    ]).toStrictEqual([true, false, true]);
  });

  it("reports what is typed", () => {
    const onInput = vi.fn<(value: string) => void>();
    const screen = render(() => (
      <Input
        placeholder="Name"
        onInput={(event) => {
          onInput(event.currentTarget.value);
        }}
      />
    ));
    fireEvent.input(screen.getByPlaceholderText("Name"), {
      target: { value: "Ada" },
    });

    expect(onInput).toHaveBeenCalledWith("Ada");
  });
});

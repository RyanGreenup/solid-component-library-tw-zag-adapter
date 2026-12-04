import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Textarea } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("textarea", () => {
  afterEach(cleanup);

  it("renders a textarea and merges a custom class", () => {
    const screen = render(() => (
      <Textarea class="custom" placeholder="Notes" />
    ));
    const textarea = screen.getByPlaceholderText("Notes");

    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea.dataset["slot"]).toBe("textarea");
    expect(textarea.classList.contains("custom")).toBe(true);
    expect(textarea.classList.contains("min-h-16")).toBe(true);
  });

  it("reports what is typed", () => {
    const onInput = vi.fn<(value: string) => void>();
    const screen = render(() => (
      <Textarea
        placeholder="Notes"
        onInput={(event) => {
          onInput(event.currentTarget.value);
        }}
      />
    ));
    fireEvent.input(screen.getByPlaceholderText("Notes"), {
      target: { value: "Two\nlines" },
    });

    expect(onInput).toHaveBeenCalledWith("Two\nlines");
  });

  // nov-14 took the label and disabled state from Ark's field, which is not
  // ported: the textarea takes them as plain attributes.
  it("is named by a label and can be disabled", () => {
    const screen = render(() => (
      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the label wraps `Textarea`, which renders a <textarea>; the rule cannot see through the component
      <label>
        Notes
        <Textarea disabled />
      </label>
    ));
    const textarea = screen.getByLabelText("Notes");

    expect(textarea.dataset["slot"]).toBe("textarea");
    expect(textarea.hasAttribute("disabled")).toBe(true);
  });
});

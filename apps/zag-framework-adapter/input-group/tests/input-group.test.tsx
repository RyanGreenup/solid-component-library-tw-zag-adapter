import { fireEvent, render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("input group", () => {
  it("renders a medium group whose input takes the group's size", () => {
    const screen = render(() => (
      <InputGroup aria-label="Search">
        <InputGroupInput placeholder="Search" />
      </InputGroup>
    ));
    const group = screen.getByRole("group", { name: "Search" });
    const input = screen.getByPlaceholderText("Search");

    expect(group.dataset["slot"]).toBe("input-group");
    expect(group.dataset["size"]).toBe("md");
    expect(input.dataset["slot"]).toBe("input-group-control");
    expect(input.dataset["size"]).toBe("md");
  });

  it("passes its size to the input unless the input sets one", () => {
    const screen = render(() => (
      <InputGroup aria-label="Sizes" size="lg">
        <InputGroupInput placeholder="Inherits" />
        <InputGroupInput placeholder="Own" size="sm" />
      </InputGroup>
    ));
    const group = screen.getByRole("group", { name: "Sizes" });

    expect(group.dataset["size"]).toBe("lg");
    expect(group.classList.contains("h-9")).toBe(true);
    expect(screen.getByPlaceholderText("Inherits").dataset["size"]).toBe("lg");
    expect(screen.getByPlaceholderText("Own").dataset["size"]).toBe("sm");
  });

  it("places an addon where `align` says", () => {
    const screen = render(() => (
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder="example.com" />
        <InputGroupAddon align="inline-end">.com</InputGroupAddon>
      </InputGroup>
    ));
    const start = screen.getByText("https://").parentElement;

    expect(start?.dataset["slot"]).toBe("input-group-addon");
    expect(start?.dataset["align"]).toBe("inline-start");
    expect(screen.getByText(".com").dataset["align"]).toBe("inline-end");
  });

  it("focuses the input when its addon is clicked", () => {
    const screen = render(() => (
      <InputGroup>
        <InputGroupAddon>Search</InputGroupAddon>
        <InputGroupInput placeholder="Query" />
      </InputGroup>
    ));
    fireEvent.click(screen.getByText("Search"));

    expect(document.activeElement).toBe(screen.getByPlaceholderText("Query"));
  });

  it("focuses a textarea control when its addon is clicked", () => {
    const screen = render(() => (
      <InputGroup>
        <InputGroupTextarea placeholder="Message" />
        <InputGroupAddon align="block-end">Markdown</InputGroupAddon>
      </InputGroup>
    ));
    fireEvent.click(screen.getByText("Markdown"));

    expect(document.activeElement).toBe(screen.getByPlaceholderText("Message"));
  });

  it("leaves a click on an addon's button to the button", () => {
    const onClick = vi.fn<() => void>();
    const screen = render(() => (
      <InputGroup>
        <InputGroupInput placeholder="Query" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={onClick}>Go</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    ));
    const button = screen.getByRole("button", { name: "Go" });
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(
      screen.getByPlaceholderText("Query"),
    );
  });

  it("renders a small ghost button by default", () => {
    const screen = render(() => <InputGroupButton>Go</InputGroupButton>);
    const button = screen.getByRole("button", { name: "Go" });

    expect(button.getAttribute("type")).toBe("button");
    expect(button.dataset["slot"]).toBe("input-group-button");
    expect(button.dataset["size"]).toBe("xs");
    expect(button.dataset["variant"]).toBe("ghost");
  });
});

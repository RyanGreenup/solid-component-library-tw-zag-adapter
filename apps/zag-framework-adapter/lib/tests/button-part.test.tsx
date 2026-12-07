/**
 * `ButtonPart`, through the package's entry: the part's defaults, the
 * caller's props and the machine's on one button, or on the element `render`
 * draws. The machine is a signal here; `toggle.test.tsx` covers a real one.
 */
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { ButtonPart } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/**
 * Read some of an element's attributes.
 *
 * @param element - The element.
 * @param names - The attributes to read.
 * @returns Each name with its value, `undefined` when it is absent.
 */
const attributes = (
  element: Element,
  names: readonly string[],
): Record<string, string | undefined> =>
  Object.fromEntries(
    names.map((name) => [name, element.getAttribute(name) ?? undefined]),
  );

describe("button part", () => {
  it("draws a button of type button, with defaults, caller and machine in rising authority", () => {
    expect.hasAssertions();

    const { unmount } = render(() => (
      <form>
        <ButtonPart
          class="caller"
          data-slot="caller-slot"
          defaults={{ "data-slot": "part", title: "part" }}
          id="caller-id"
          machineProps={() => ({ "aria-expanded": "false", id: "machine-id" })}
        >
          Open
        </ButtonPart>
      </form>
    ));
    const button = screen.getByRole("button", { name: "Open" });

    expect(
      attributes(button, [
        "type",
        "title",
        "data-slot",
        "class",
        "id",
        "aria-expanded",
      ]),
    ).toStrictEqual({
      "aria-expanded": "false",
      class: "caller",
      "data-slot": "caller-slot",
      id: "machine-id",
      title: "part",
      type: "button",
    });

    unmount();
  });

  it("lets the machine or the caller set another type", () => {
    expect.hasAssertions();

    const { unmount } = render(() => (
      <>
        <ButtonPart machineProps={() => ({ type: "submit" })}>
          Machine
        </ButtonPart>
        <ButtonPart type="reset">Caller</ButtonPart>
      </>
    ));

    expect(
      screen.getByRole("button", { name: "Machine" }).getAttribute("type"),
    ).toBe("submit");
    expect(
      screen.getByRole("button", { name: "Caller" }).getAttribute("type"),
    ).toBe("reset");

    unmount();
  });

  it("runs the caller's handler, then the machine's", () => {
    expect.hasAssertions();

    const calls: string[] = [];
    const { unmount } = render(() => (
      <ButtonPart
        machineProps={() => ({
          onClick: () => {
            calls.push("machine");
          },
        })}
        onClick={() => {
          calls.push("caller");
        }}
      >
        Go
      </ButtonPart>
    ));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(calls).toStrictEqual(["caller", "machine"]);

    unmount();
  });

  it("follows the machine in place: the node and its content are kept", () => {
    expect.hasAssertions();

    const [open, setOpen] = createSignal(false);
    const { unmount } = render(() => (
      <ButtonPart machineProps={() => ({ "aria-expanded": String(open()) })}>
        <span>Menu</span>
      </ButtonPart>
    ));
    const button = screen.getByRole("button", { name: "Menu" });
    const content = button.firstElementChild;
    setOpen(true);
    flush();

    expect(screen.getByRole("button", { name: "Menu" })).toBe(button);
    expect(button.firstElementChild).toBe(content);
    expect(button.getAttribute("aria-expanded")).toBe("true");

    unmount();
  });

  it("hands render the merged props, without children, and draws its element instead", () => {
    expect.hasAssertions();

    const [open, setOpen] = createSignal(false);
    const { unmount } = render(() => (
      <ButtonPart
        defaults={{ "data-slot": "part" }}
        machineProps={() => ({
          "aria-expanded": String(open()),
          id: "machine-id",
        })}
        render={(props) => (
          <button
            data-children={String("children" in props())}
            data-drawn=""
            {...props()}
          >
            Drawn
          </button>
        )}
        title="caller"
      />
    ));
    const drawn = screen.getByRole("button", { name: "Drawn" });

    expect(screen.getAllByRole("button")).toStrictEqual([drawn]);
    // `type="button"` is a default for the part's own button only.
    expect(
      attributes(drawn, ["id", "title", "data-slot", "type", "data-children"]),
    ).toStrictEqual({
      "data-children": "false",
      "data-slot": "part",
      id: "machine-id",
      title: "caller",
      type: undefined,
    });

    setOpen(true);
    flush();

    expect(drawn.getAttribute("aria-expanded")).toBe("true");

    unmount();
  });

  it("puts a part's own content beside a caller's render, which wins", () => {
    expect.hasAssertions();

    const { unmount } = render(() => (
      <ButtonPart render={(props) => <button {...props()}>Rendered</button>}>
        Own
      </ButtonPart>
    ));

    expect(screen.getByRole("button").textContent).toBe("Rendered");

    unmount();
  });
});

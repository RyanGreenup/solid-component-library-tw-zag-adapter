/**
 * The checkbox in Chromium, ported from nov-14's `ui-checkbox` tests: labels,
 * the submitted value, indeterminate state, disabling, form reset, groups and
 * the hook with its provider. nov-14 named the box with Ark's `ark.label`; a
 * plain `<label for>` does the same here, and `CheckboxLabel` replaces Ark's
 * Field wiring.
 */
import { cleanup, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Checkbox,
  CheckboxGroup,
  CheckboxLabel,
  CheckboxRootProvider,
  useCheckbox,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("checkbox", () => {
  afterEach(cleanup);

  it("toggles the native input and submitted form value through its label", async () => {
    const screen = render(() => (
      <form aria-label="Preferences">
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the Checkbox with this id renders the input */}
        <label for="newsletter">Newsletter</label>
        <Checkbox id="newsletter" name="newsletter" value="weekly" />
      </form>
    ));
    const input = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Newsletter",
    });
    const form = screen.getByRole<HTMLFormElement>("form", {
      name: "Preferences",
    });

    expect(new FormData(form).has("newsletter")).toBe(false);

    screen.getByText("Newsletter").click();
    await vi.waitFor(() => {
      expect(input.checked).toBe(true);
      // The machine state lands a tick after the native property
      expect(input.closest("label")?.dataset["state"]).toBe("checked");
      expect(new FormData(form).get("newsletter")).toBe("weekly");
    });
    input.click();
    await vi.waitFor(() => {
      expect(input.checked).toBe(false);
      expect(new FormData(form).has("newsletter")).toBe(false);
    });
  });

  it("names and toggles the input through its own label part", async () => {
    const screen = render(() => (
      <Checkbox name="terms">
        <CheckboxLabel>Accept terms</CheckboxLabel>
      </Checkbox>
    ));
    const input = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Accept terms",
    });
    screen.getByText("Accept terms").click();
    await vi.waitFor(() => {
      expect(input.checked).toBe(true);
      expect(
        screen.container.querySelector('[data-slot="checkbox"]'),
      ).toHaveProperty("dataset.checked", "");
    });
  });

  it("initializes mixed state and changes it to checked", async () => {
    const screen = render(() => (
      <Checkbox aria-label="Mixed" defaultChecked="indeterminate" />
    ));
    const input = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Mixed",
    });
    await vi.waitFor(() => {
      expect(input.indeterminate).toBe(true);
    });
    input.click();
    await vi.waitFor(() => {
      expect(input.indeterminate).toBe(false);
      expect(input.checked).toBe(true);
    });

    expect(
      screen.container.querySelector('[data-slot="checkbox-control"]'),
    ).not.toBeNull();
    expect(
      screen.container.querySelectorAll('[data-slot="checkbox-indicator"]'),
    ).toHaveLength(2);
  });

  it("preserves disabled state and excludes disabled values from forms", async () => {
    const screen = render(() => (
      <form aria-label="Preferences">
        <Checkbox aria-label="Locked" defaultChecked disabled name="locked" />
      </form>
    ));
    const input = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Locked",
    });
    input.click();
    await vi.waitFor(() => {
      expect(input.disabled).toBe(true);
      expect(input.checked).toBe(true);
    });
    const form = screen.getByRole<HTMLFormElement>("form", {
      name: "Preferences",
    });

    expect(new FormData(form).has("locked")).toBe(false);
  });

  it("restores the initial checked state when its form resets", async () => {
    const screen = render(() => (
      <form aria-label="Preferences">
        <Checkbox aria-label="Alerts" defaultChecked name="alerts" />
      </form>
    ));
    const input = screen.getByRole<HTMLInputElement>("checkbox");
    input.click();
    await vi.waitFor(() => {
      expect(input.checked).toBe(false);
    });
    screen.getByRole<HTMLFormElement>("form", { name: "Preferences" }).reset();
    await vi.waitFor(() => {
      expect(input.checked).toBe(true);
    });
  });

  it("updates a group value when a member is selected", async () => {
    const onValueChange = vi.fn<(value: string[]) => void>();
    const screen = render(() => (
      <form aria-label="Channels">
        <CheckboxGroup
          defaultValue={["email"]}
          name="channels"
          onValueChange={onValueChange}
        >
          {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the Checkbox with this id renders the input */}
          <label for="email">Email</label>
          <Checkbox id="email" value="email" />
          {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the Checkbox with this id renders the input */}
          <label for="sms">SMS</label>
          <Checkbox id="sms" value="sms" />
        </CheckboxGroup>
      </form>
    ));
    const email = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Email",
    });
    const sms = screen.getByRole<HTMLInputElement>("checkbox", { name: "SMS" });

    expect(email.checked).toBe(true);

    sms.click();
    await vi.waitFor(() => {
      expect(sms.checked).toBe(true);
      expect(onValueChange).toHaveBeenCalledWith(["email", "sms"]);
    });

    expect(
      new FormData(screen.getByRole<HTMLFormElement>("form")).getAll(
        "channels",
      ),
    ).toStrictEqual(["email", "sms"]);
    expect(
      screen.container.querySelector('[data-slot="checkbox-group"]'),
    ).not.toBeNull();
  });

  it("supports the hook and root provider composition", async () => {
    const screen = render(() => {
      const checkbox = useCheckbox({ defaultChecked: true });
      return <CheckboxRootProvider aria-label="Provider" value={checkbox} />;
    });
    const input = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Provider",
    });

    expect(input.checked).toBe(true);

    input.click();
    await vi.waitFor(() => {
      expect(input.checked).toBe(false);
    });
  });
});

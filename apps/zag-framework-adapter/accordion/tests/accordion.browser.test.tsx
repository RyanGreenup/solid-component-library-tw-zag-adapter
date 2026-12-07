/**
 * The accordion in Chromium: nov-14's three cases, then what the item's
 * collapsible adds (the measured height, the closing animation, no animation
 * on load).
 */
import type { JSX } from "@solidjs/web";

import { cleanup, render } from "@solidjs/testing-library";
import { createRenderEffect } from "solid-js";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { userEvent } from "vitest/browser";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  useAccordionItemState,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

type Changed = (details: { value: string[] }) => void;

/** One item, closed unless `defaultValue` opens it. */
const Details = (props: {
  defaultValue?: string[];
  onValueChange?: Changed;
}): JSX.Element => (
  <Accordion
    {...(props.defaultValue === undefined
      ? {}
      : { defaultValue: props.defaultValue })}
    {...(props.onValueChange === undefined
      ? {}
      : { onValueChange: props.onValueChange })}
  >
    <AccordionItem value="details">
      <AccordionTrigger>Details</AccordionTrigger>
      <AccordionContent>Panel contents</AccordionContent>
    </AccordionItem>
  </Accordion>
);

describe("accordion", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens a lazily mounted panel and reports its value", async () => {
    const changed = vi.fn<Changed>();
    const screen = render(() => <Details onValueChange={changed} />);
    const trigger = screen.getByRole("button", { name: "Details" });

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Panel contents")).toBeNull();

    await userEvent.click(trigger);

    await vi.waitFor(() => {
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    expect(screen.getByRole("region", { name: "Details" })).toHaveTextContent(
      "Panel contents",
    );

    // The collapsible measures the panel for the slide animations.
    await vi.waitFor(() => {
      expect(
        screen
          .getByRole("region", { name: "Details" })
          .style.getPropertyValue("--height"),
      ).toMatch(/^[1-9][\d.]*px$/u);
    });

    expect(changed).toHaveBeenLastCalledWith({
      reason: "trigger-click",
      value: ["details"],
    });
  });

  it("collapses an initially open item by default", async () => {
    const changed = vi.fn<Changed>();
    const screen = render(() => (
      <Details defaultValue={["details"]} onValueChange={changed} />
    ));
    const trigger = screen.getByRole("button", { name: "Details" });
    await userEvent.click(trigger);

    await vi.waitFor(() => {
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    expect(changed).toHaveBeenLastCalledWith({
      reason: "trigger-click",
      value: [],
    });
  });

  it("keeps horizontal panels mounted and disabled items disabled", () => {
    const screen = render(() => (
      <Accordion orientation="horizontal">
        <AccordionItem disabled value="locked">
          <AccordionTrigger>Locked</AccordionTrigger>
          <AccordionContent>Retained panel</AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const trigger = screen.getByRole("button", { name: "Locked" });

    expect(trigger).toHaveAttribute("data-orientation", "horizontal");
    expect(trigger).toBeDisabled();
    expect(screen.getByText("Retained panel")).toBeInTheDocument();
  });

  it("does not animate a panel that starts open", () => {
    const screen = render(() => <Details defaultValue={["details"]} />);
    const panel = screen.getByRole("region", { name: "Details" });

    expect(panel).toBeVisible();
    expect(panel).not.toHaveAttribute("data-state");
  });

  it("stays mounted while it animates closed, then unmounts", async () => {
    // The tests load no stylesheet, so give the panel an exit animation here.
    const style = document.createElement("style");
    style.textContent = `
      @keyframes test-slide-up { from { height: var(--height); } to { height: 0; } }
      [data-slot="accordion-content"][data-state="closed"] {
        animation: test-slide-up 150ms linear;
      }`;
    document.head.append(style);
    onTestFinished(() => {
      style.remove();
    });
    const screen = render(() => <Details defaultValue={["details"]} />);
    const panel = screen.getByRole("region", { name: "Details" });
    await userEvent.click(screen.getByRole("button", { name: "Details" }));

    // The slide-up animation holds it in the DOM, marked closed.
    expect(panel).toHaveAttribute("data-state", "closed");
    expect(panel).toBeInTheDocument();

    await vi.waitFor(() => {
      expect(screen.queryByText("Panel contents")).toBeNull();
    });
  });

  it("moves focus between enabled triggers with the arrow keys", async () => {
    const screen = render(() => (
      <Accordion>
        <AccordionItem value="one">
          <AccordionTrigger>One</AccordionTrigger>
          <AccordionContent>First</AccordionContent>
        </AccordionItem>
        <AccordionItem disabled value="two">
          <AccordionTrigger>Two</AccordionTrigger>
          <AccordionContent>Second</AccordionContent>
        </AccordionItem>
        <AccordionItem value="three">
          <AccordionTrigger>Three</AccordionTrigger>
          <AccordionContent>Third</AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const one = screen.getByRole("button", { name: "One" });
    const three = screen.getByRole("button", { name: "Three" });
    one.focus();
    await userEvent.keyboard("{ArrowDown}");

    // The disabled item is skipped.
    expect(three).toHaveFocus();

    await userEvent.keyboard("{ArrowDown}");

    // Past the last trigger, focus wraps to the first.
    expect(one).toHaveFocus();

    await userEvent.keyboard("{End}");

    expect(three).toHaveFocus();
  });

  it("re-runs a reader of expanded only when the item opens or closes", async () => {
    const reads: boolean[] = [];
    const Probe = (): JSX.Element => {
      const state = useAccordionItemState();
      createRenderEffect(
        () => state.expanded(),
        (expanded) => {
          reads.push(expanded);
        },
      );
      return undefined;
    };
    const screen = render(() => (
      <Accordion>
        <AccordionItem value="one">
          <AccordionTrigger>One</AccordionTrigger>
          <Probe />
          <AccordionContent>First</AccordionContent>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionTrigger>Two</AccordionTrigger>
          <AccordionContent>Second</AccordionContent>
        </AccordionItem>
      </Accordion>
    ));
    const one = screen.getByRole("button", { name: "One" });
    one.focus();
    screen.getByRole("button", { name: "Two" }).focus();
    one.focus();

    expect(reads).toStrictEqual([false]);

    await userEvent.click(one);

    await vi.waitFor(() => {
      expect(reads).toStrictEqual([false, true]);
    });
  });
});

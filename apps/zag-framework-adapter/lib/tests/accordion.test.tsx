/**
 * An accordion on the adapter: a machine whose value is a list, driven by
 * clicks, by bursts of queued events, by the parent, and across a remount.
 */
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import { Accordion, MultiAccordion } from "./fixtures/accordion.js";
import { press, settle, withoutDiagnostics } from "./support/harness.js";

vi.setConfig({ testTimeout: 5000 });

interface Faq {
  answer: string;
  id: string;
  question: string;
}

const FAQS: readonly Faq[] = [
  { answer: "First answer", id: "one", question: "First?" },
  { answer: "Second answer", id: "two", question: "Second?" },
  { answer: "Third answer", id: "three", question: "Third?" },
];

/**
 * A trigger, found by its question.
 *
 * @param name - The question.
 * @returns The trigger button.
 */
const trigger = (name: string): HTMLElement =>
  screen.getByRole("button", { name });

/**
 * Whether each item is open, in order.
 *
 * @returns One flag per item.
 */
const openState = (): boolean[] =>
  FAQS.map(
    (faq) => trigger(faq.question).getAttribute("aria-expanded") === "true",
  );

/**
 * Click the triggers in turn, `count` times in all, with no settling.
 *
 * @param count - How many clicks.
 */
const clickBurst = (count: number): void => {
  const triggers = FAQS.map((faq) => trigger(faq.question));
  for (let index = 0; index < count; index += 1) {
    const target = triggers[index % triggers.length];
    if (target) {
      target.focus();
      fireEvent.click(target);
    }
  }
};

/**
 * A parent's answer to a change that it applies only while `accept` is true.
 *
 * @param accept - Whether the parent takes changes right now.
 * @param apply - What the parent does with a change it takes.
 * @returns The `onValueChange` to pass.
 */
const whenAccepted =
  (accept: () => boolean, apply: (next: string[]) => void) =>
  (next: string[]): void => {
    if (accept()) {
      apply(next);
    }
  };

interface ControlledProps {
  onValueChange: (next: string[]) => void;
  value: string[];
}

/**
 * Render an accordion that owns its value, starting with the second item open.
 *
 * @param onValueChange - Told of every change.
 * @returns The render's `unmount`.
 */
const renderUncontrolled = (
  onValueChange?: (value: string[]) => void,
): (() => void) =>
  render(() => (
    <Accordion
      defaultValue={["two"]}
      items={FAQS}
      itemTitle={(faq) => faq.question}
      itemValue={(faq) => faq.id}
      onValueChange={onValueChange}
    >
      {(faq) => <p>{faq.answer}</p>}
    </Accordion>
  )).unmount;

/**
 * Render an accordion whose value the parent controls.
 *
 * @param props - The parent's value and its answer to a change.
 * @returns The render's `unmount`.
 */
const renderControlled = (props: ControlledProps): (() => void) =>
  render(() => (
    <Accordion
      items={FAQS}
      itemTitle={(faq) => faq.question}
      itemValue={(faq) => faq.id}
      onValueChange={props.onValueChange}
      value={props.value}
    >
      {(faq) => <p>{faq.answer}</p>}
    </Accordion>
  )).unmount;

describe("accordion, uncontrolled", () => {
  it("starts from defaultValue, keeps one item open, reports changes", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: uncontrolled", async () => {
      const onValueChange = vi.fn<(value: string[]) => void>();
      const unmount = renderUncontrolled(onValueChange);
      await settle();

      expect(openState()).toStrictEqual([false, true, false]);

      await press(trigger("First?"));

      expect(openState()).toStrictEqual([true, false, false]);

      await press(trigger("Third?"));

      expect(openState()).toStrictEqual([false, false, true]);
      expect(onValueChange.mock.calls).toStrictEqual([[["one"]], [["three"]]]);

      unmount();
    });
  });

  it("collapses the open item when it is clicked again", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: collapse", async () => {
      const unmount = renderUncontrolled();
      await settle();
      await press(trigger("Second?"));

      expect(openState()).toStrictEqual([false, false, false]);

      unmount();
    });
  });

  it("settles on the last click of a rapid burst", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: burst", async () => {
      const unmount = renderUncontrolled();
      await settle();
      // 30 clicks with no settling in between: every event queues inside the
      // machine before any is handled.
      clickBurst(30);
      await settle();

      expect(openState()).toStrictEqual([false, false, true]);

      unmount();
    });
  });

  it("starts fresh and works again after being unmounted", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: remount", async () => {
      const unmountFirst = renderUncontrolled();
      await settle();
      await press(trigger("First?"));

      expect(openState()).toStrictEqual([true, false, false]);

      unmountFirst();
      await settle();
      const unmountSecond = renderUncontrolled();
      await settle();

      expect(openState()).toStrictEqual([false, true, false]);

      await press(trigger("Third?"));

      expect(openState()).toStrictEqual([false, false, true]);

      unmountSecond();
    });
  });
});

describe("accordion, controlled", () => {
  it("the parent signal is the source of truth", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: controlled", async () => {
      const [value, setValue] = createSignal<string[]>([]);
      const [accept, setAccept] = createSignal(false);
      const accepted: string[][] = [];
      const unmount = renderControlled({
        onValueChange: whenAccepted(accept, (next) => {
          accepted.push(next);
          setValue(next);
        }),
        get value() {
          return value();
        },
      });
      await settle();
      // The parent ignores the change, so nothing opens.
      await press(trigger("First?"));

      expect(openState()).toStrictEqual([false, false, false]);

      setAccept(true);
      flush();
      await press(trigger("First?"));

      expect(openState()).toStrictEqual([true, false, false]);
      expect(accepted).toStrictEqual([["one"]]);

      unmount();
    });
  });

  it("follows the parent when it changes the value itself", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: parent driven", async () => {
      const [value, setValue] = createSignal<string[]>(["one"]);
      const reported: string[][] = [];
      const unmount = renderControlled({
        onValueChange: (next) => {
          reported.push(next);
          setValue(next);
        },
        get value() {
          return value();
        },
      });
      await settle();
      setValue(["three"]);
      await settle();

      expect(openState()).toStrictEqual([false, false, true]);

      setValue([]);
      await settle();

      expect(openState()).toStrictEqual([false, false, false]);

      // Still interactive after being driven from outside.
      await press(trigger("First?"));

      expect(openState()).toStrictEqual([true, false, false]);
      // Changes the parent made are not reported back; only the click is.
      expect(reported).toStrictEqual([["one"]]);

      unmount();
    });
  });
});

describe("accordion, multiple", () => {
  it("opens and closes items independently", async () => {
    expect.hasAssertions();

    await withoutDiagnostics("accordion: multiple", async () => {
      const { unmount } = render(() => (
        <MultiAccordion
          items={FAQS}
          itemTitle={(faq) => faq.question}
          itemValue={(faq) => faq.id}
        >
          {(faq) => <p>{faq.answer}</p>}
        </MultiAccordion>
      ));
      await settle();
      await press(trigger("First?"));
      await press(trigger("Third?"));

      expect(openState()).toStrictEqual([true, false, true]);

      await press(trigger("First?"));

      expect(openState()).toStrictEqual([false, false, true]);

      unmount();
    });
  });
});

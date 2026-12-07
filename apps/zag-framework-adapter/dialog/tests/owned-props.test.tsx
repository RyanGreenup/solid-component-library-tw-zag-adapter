/**
 * The props a button part refuses are the ones the machine sets on it and
 * `mergePartProps` cannot share: everything but handlers and `data-*`. The lists
 * are written by hand in `dialog.tsx`, so this holds them to what Zag returns.
 * A Zag upgrade that adds or drops one fails here.
 */
import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/testing-library";
import { untrack } from "solid-js";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import type { DialogCloseProps, DialogTriggerProps } from "../src/index.js";

import {
  CLOSE_OWNED_PROPS,
  Dialog,
  TRIGGER_OWNED_PROPS,
  useDialogContext,
} from "../src/dialog.jsx";

vi.setConfig({ testTimeout: 5000 });

/** A `render` function, for the type checks. */
type Draw = () => JSX.Element;

interface MachineProps {
  close: object;
  trigger: object;
}

// A handler runs beside the caller's, and nobody passes the machine's
// `data-*`, so neither is refused.
const owned = (props: object): Set<string> =>
  new Set(
    Object.keys(props).filter(
      (key) => !key.startsWith("on") && !key.startsWith("data-"),
    ),
  );

const readMachineProps = (): MachineProps => {
  const seen: MachineProps = { close: {}, trigger: {} };
  const Probe = (): JSX.Element => {
    const dialog = useDialogContext();
    // One look at the keys; nothing here has to follow the machine.
    untrack(() => {
      seen.close = dialog.api.getCloseTriggerProps();
      seen.trigger = dialog.api.getTriggerProps();
    });
    return <span />;
  };
  // `dir` is only among the machine's props when the dialog has one.
  render(() => (
    <Dialog dir="ltr">
      <Probe />
    </Dialog>
  ));
  return seen;
};

describe("machine-owned props", () => {
  it("lists every prop the machine sets on the trigger", () => {
    expect.hasAssertions();
    expect(owned(readMachineProps().trigger)).toStrictEqual(
      new Set<string>(TRIGGER_OWNED_PROPS),
    );
  });

  it("lists every prop the machine sets on a close button", () => {
    expect.hasAssertions();
    expect(owned(readMachineProps().close)).toStrictEqual(
      new Set<string>(CLOSE_OWNED_PROPS),
    );
  });

  it("refuses them in the parts' types and keeps the rest", () => {
    expect.hasAssertions();

    type TriggerOwned = (typeof TRIGGER_OWNED_PROPS)[number];
    type CloseOwned = (typeof CLOSE_OWNED_PROPS)[number];

    expectTypeOf<DialogTriggerProps[TriggerOwned]>().toEqualTypeOf<undefined>();
    expectTypeOf<DialogCloseProps[CloseOwned]>().toEqualTypeOf<undefined>();
    // The close button has no id of the machine's, so the caller's stands.
    expectTypeOf<DialogCloseProps["id"]>().not.toEqualTypeOf<undefined>();
    expectTypeOf<DialogTriggerProps>().toHaveProperty("onClick");
    expectTypeOf<DialogCloseProps>().toHaveProperty("onClick");

    // `render` draws its own element, so children beside it would be dropped
    // without a word: the parts take one or the other.
    expectTypeOf<{ children: string }>().toExtend<DialogTriggerProps>();
    expectTypeOf<{ render: Draw }>().toExtend<DialogTriggerProps>();
    expectTypeOf<{ children: string; render: Draw }>().not.toExtend<
      DialogTriggerProps | DialogCloseProps
    >();

    expect(TRIGGER_OWNED_PROPS).toContain("id");
  });
});

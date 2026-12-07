/**
 * `mergePartProps` is pure, so these need no machine and no DOM.
 */
import { describe, expect, it, vi } from "vitest";

import { mergePartProps } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

describe("mergePartProps", () => {
  it("takes the last defined value of a plain prop", () => {
    expect.hasAssertions();

    const merged = mergePartProps<Record<string, unknown>>(
      { "data-slot": "trigger", id: "default", title: "kept" },
      { "data-slot": "mine", id: "caller" },
      { id: "machine", title: undefined },
    );

    expect(merged).toStrictEqual({
      "data-slot": "mine",
      id: "machine",
      title: "kept",
    });
  });

  it("runs every source's handler, in order", () => {
    expect.hasAssertions();

    const calls: string[] = [];
    const merged = mergePartProps<{ onClick: (event: string) => void }>(
      { onClick: (event: string) => calls.push(`caller ${event}`) },
      undefined,
      { onClick: (event: string) => calls.push(`machine ${event}`) },
    );
    merged.onClick("click");

    expect(calls).toStrictEqual(["caller click", "machine click"]);
  });

  it("runs every source's ref, in order", () => {
    expect.hasAssertions();

    const calls: string[] = [];
    const merged = mergePartProps<{ ref: (element: string) => void }>(
      { ref: (element: string) => calls.push(`caller ${element}`) },
      { ref: (element: string) => calls.push(`presence ${element}`) },
    );
    merged.ref("div");

    expect(calls).toStrictEqual(["caller div", "presence div"]);
  });

  it("runs a bound [handler, data] pair beside a function, with its data", () => {
    expect.hasAssertions();

    const calls: string[] = [];
    const merged = mergePartProps<{ onClick: (event: string) => void }>(
      {
        onClick: [
          (data: string, event: string) =>
            calls.push(`caller ${data} ${event}`),
          "row-1",
        ],
      },
      { onClick: (event: string) => calls.push(`machine ${event}`) },
    );
    merged.onClick("click");

    expect(calls).toStrictEqual(["caller row-1 click", "machine click"]);
  });

  it("lets a later value win when one of them cannot be called", () => {
    expect.hasAssertions();

    const handler = vi.fn<() => void>();
    const merged = mergePartProps<Record<string, unknown>>(
      { onClick: "not a handler" },
      { onClick: handler },
    );

    expect(merged["onClick"]).toBe(handler);
  });

  it("runs the machine's handler when the caller's throws, then rethrows", () => {
    expect.hasAssertions();

    const machine = vi.fn<() => void>();
    const merged = mergePartProps<{ onClick: () => void }>(
      {
        onClick: () => {
          throw new Error("caller failed");
        },
      },
      { onClick: machine },
    );

    expect(() => {
      merged.onClick();
    }).toThrow("caller failed");
    expect(machine).toHaveBeenCalledOnce();
  });

  it("gives back the same composed function for the same inputs", () => {
    expect.hasAssertions();

    // Solid's spread re-runs a ref and rebinds a handler when its identity
    // changes, so merging again on a publish must not make a new one.
    const caller = vi.fn<(element: string) => void>();
    const presence = vi.fn<(element: string) => void>();
    const first = mergePartProps<{ ref: unknown }>(
      { ref: caller },
      { ref: presence },
    );
    const second = mergePartProps<{ ref: unknown }>(
      { ref: caller },
      { ref: presence },
    );

    expect(second.ref).toBe(first.ref);

    // A bound pair too, when the same pair is passed again.
    const bound = [vi.fn<(data: string) => void>(), "row-1"];
    const handler = vi.fn<() => void>();
    const once = mergePartProps<{ onClick: unknown }>(
      { onClick: bound },
      { onClick: handler },
    );
    const again = mergePartProps<{ onClick: unknown }>(
      { onClick: bound },
      { onClick: handler },
    );

    expect(again.onClick).toBe(once.onClick);
  });

  it("merges style objects by declaration, the later source winning", () => {
    expect.hasAssertions();

    const merged = mergePartProps<Record<string, unknown>>(
      { style: { height: "120px", position: "static" } },
      { style: { "--thumb": "8px", position: "relative" } },
    );

    expect(merged["style"]).toStrictEqual({
      "--thumb": "8px",
      height: "120px",
      position: "relative",
    });
  });

  it("joins style text and a style object as text, in order", () => {
    expect.hasAssertions();

    const merged = mergePartProps<Record<string, unknown>>(
      { style: "height: 120px" },
      { style: { "--thumb": "8px", position: "relative" } },
    );

    expect(merged["style"]).toBe("height: 120px;--thumb:8px;position:relative");
  });

  it("treats a null style as none and leaves out empty declarations", () => {
    expect.hasAssertions();

    const afterNull = mergePartProps<Record<string, unknown>>(
      // oxlint-disable-next-line unicorn/no-null -- a null style is the case under test
      { style: null },
      { style: "--thumb:8px" },
    );
    const emptyDeclaration = mergePartProps<Record<string, unknown>>(
      { style: "height: 120px" },
      { style: { position: undefined, width: "4px" } },
    );

    expect(afterNull["style"]).toBe("--thumb:8px");
    expect(emptyDeclaration["style"]).toBe("height: 120px;width:4px");
  });

  it("never copies children, and never reads them", () => {
    expect.hasAssertions();

    const read = vi.fn<() => string>(() => "child");
    const source = {
      get children(): string {
        return read();
      },
      id: "caller",
    };
    const merged = mergePartProps<{ children?: string; id: string }>(source, {
      children: "machine",
    });

    expect(merged).toStrictEqual({ id: "caller" });
    expect(read).not.toHaveBeenCalled();
  });
});

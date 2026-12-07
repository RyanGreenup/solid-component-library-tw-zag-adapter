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

  it("does not compose a handler that is not a function", () => {
    expect.hasAssertions();

    const bound = [vi.fn<() => void>(), "data"];
    const handler = vi.fn<() => void>();
    const merged = mergePartProps<Record<string, unknown>>(
      { onClick: bound },
      { onClick: handler },
    );

    expect(merged["onClick"]).toBe(handler);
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

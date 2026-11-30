import { describe, expect, it, vi } from "vitest";

import { cssObject, toSolidProps } from "../src/normalize-props.js";

vi.setConfig({ testTimeout: 5000 });

const handler = (): string => "handled";

describe("toSolidProps", () => {
  it("renames the props whose names differ in Solid", () => {
    expect.hasAssertions();

    const props = toSolidProps({
      className: "a",
      defaultChecked: true,
      defaultValue: "b",
      htmlFor: "c",
      onBlur: handler,
      onChange: handler,
      onDoubleClick: handler,
      onFocus: handler,
    });

    expect(props).toStrictEqual({
      checked: true,
      class: "a",
      for: "c",
      onDblClick: handler,
      onFocusIn: handler,
      onFocusOut: handler,
      onInput: handler,
      value: "b",
    });
  });

  it("passes every other prop through unchanged", () => {
    expect.hasAssertions();

    const props = { "data-part": "root", id: "x", onClick: handler };

    expect(toSolidProps(props)).toStrictEqual(props);
  });

  it("writes boolean aria values as strings", () => {
    expect.hasAssertions();
    expect(
      toSolidProps({ "aria-label": "x", "aria-pressed": false }),
    ).toStrictEqual({ "aria-label": "x", "aria-pressed": "false" });
  });

  it("drops readOnly when false and keeps it when true", () => {
    expect.hasAssertions();
    expect(toSolidProps({ readOnly: false })).toStrictEqual({});
    expect(toSolidProps({ readOnly: true })).toStrictEqual({ readOnly: true });
  });

  it("turns string children into textContent and drops other children", () => {
    expect.hasAssertions();
    expect(toSolidProps({ children: "hi" })).toStrictEqual({
      textContent: "hi",
    });
    expect(toSolidProps({ children: 1 })).toStrictEqual({});
  });

  it("hyphenates a style object and leaves a style string alone", () => {
    expect.hasAssertions();
    expect(toSolidProps({ style: { backgroundColor: "red" } })).toStrictEqual({
      style: { "background-color": "red" },
    });
    expect(toSolidProps({ style: "color: red" })).toStrictEqual({
      style: "color: red",
    });
  });
});

describe("cssObject", () => {
  it("hyphenates names, keeps custom properties, prefixes ms", () => {
    expect.hasAssertions();
    expect(
      cssObject({ "--gap": "1px", msTransform: "none", zIndex: 2 }),
    ).toStrictEqual({ "--gap": "1px", "-ms-transform": "none", "z-index": 2 });
  });

  it("drops values that are neither strings nor numbers", () => {
    expect.hasAssertions();
    expect(cssObject({ color: undefined, width: true })).toStrictEqual({});
  });
});

import { describe, expect, it, vi } from "vitest";

import { browserAttribute, parseColorScheme } from "../src/attributes";

vi.setConfig({ testTimeout: 5000 });

describe("browserAttribute", () => {
  it("writes false as the string the element checks for", () => {
    expect(browserAttribute(false)).toBe("false");
  });

  it("keeps the browser enabled when true or unset", () => {
    expect(browserAttribute(true)).toBe("true");
    expect(browserAttribute()).toBe("true");
  });
});

describe("parseColorScheme", () => {
  it("returns a recognized scheme", () => {
    expect(parseColorScheme("dark", "light")).toBe("dark");
    expect(parseColorScheme("light", "dark")).toBe("light");
  });

  it("falls back for unknown values", () => {
    expect(parseColorScheme("auto", "light")).toBe("light");
    expect(parseColorScheme("", "dark")).toBe("dark");
  });
});

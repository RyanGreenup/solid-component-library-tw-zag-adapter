/**
 * Structural guards. These run today, with every body still empty, and they
 * hold the rules that no type can express.
 */
import type { VanillaMachine } from "@zag-js/vanilla";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

vi.setConfig({ testTimeout: 5000 });

const packageRoot = path.join(import.meta.dirname, "..");
const workspaceRoot = path.join(packageRoot, "..", "..", "..");
const src = path.join(packageRoot, "src");

/**
 * Read every .ts and .tsx file under `src`, at any depth.
 *
 * @returns Each file's path relative to `src`, with its text.
 */
const readSources = async (): Promise<Map<string, string>> => {
  const entries = await readdir(src, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && /\.tsx?$/u.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
  const texts = await Promise.all(files.map((file) => readFile(file, "utf8")));

  return new Map(
    files.map((file, index) => [path.relative(src, file), texts[index] ?? ""]),
  );
};

/**
 * Collect the group named `value` from every match.
 *
 * @param text - The text to search.
 * @param pattern - A global pattern with a group named `value`.
 * @returns The captured strings, in order of appearance.
 */
const captures = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map((match) => match.groups?.["value"] ?? "");

const sources = await readSources();
const catalog = await readFile(
  path.join(workspaceRoot, "pnpm-workspace.yaml"),
  "utf8",
);
const zagVersions = captures(catalog, /"@zag-js\/[\w-]+": (?<value>\S+)/gu);

describe("one seam", () => {
  it("every @zag-js package has one declared home in src", () => {
    expect.hasAssertions();

    // A Zag package is imported by exactly one file, so an upstream move or
    // rename touches that file and nothing else. A new package fails here
    // until it is given a home.
    const homes = [...sources].flatMap(([file, text]) =>
      captures(text, /(?:from|import) ["'](?<value>[^"']+)["']/gu)
        .filter((name) => name.startsWith("@zag-js/"))
        .map((name) => `${name.split("/").slice(0, 2).join("/")} in ${file}`),
    );

    expect(new Set(homes)).toStrictEqual(
      new Set([
        "@zag-js/core in vanilla.ts",
        "@zag-js/presence in presence.ts",
        "@zag-js/types in normalize-props.ts",
        "@zag-js/vanilla in vanilla.ts",
      ]),
    );
  });

  it("the package exports ButtonPart, createPresence, createZag, mergePartProps and nothing else at runtime", async () => {
    expect.hasAssertions();

    const entry: object = await import("../src/index.js");

    // A set: a module namespace lists its keys in code-unit order, but
    // Vitest's transform keeps source order, and the test must pass under both.
    expect(new Set(Object.keys(entry))).toStrictEqual(
      new Set(["ButtonPart", "createPresence", "createZag", "mergePartProps"]),
    );
  });
});

describe("solid's rules", () => {
  it("no source file calls untrack", () => {
    expect.hasAssertions();

    const callers = [...sources]
      .filter(([, text]) => /\buntrack\(/u.test(text))
      .map(([file]) => file);

    expect(callers).toStrictEqual([]);
  });
});

describe("pinned zag", () => {
  it("every @zag-js package in the catalog is on one exact version", () => {
    expect.hasAssertions();
    expect(zagVersions.length).toBeGreaterThan(0);
    expect(new Set(zagVersions).size).toBe(1);
    expect(zagVersions[0]).toMatch(/^\d+\.\d+\.\d+(?:-[\w.]+)?$/u);
  });

  it("the VanillaMachine surface the adapter is built on is still there", () => {
    // If this stops compiling after an upgrade, the adapter's foundation moved:
    // vendor the vanilla runtime or follow the change, on purpose.
    type Surface = "service" | "start" | "stop" | "subscribe" | "updateProps";
    type Machine = VanillaMachine<never>;

    expectTypeOf<Surface>().toExtend<keyof Machine>();
    expectTypeOf<Machine["subscribe"]>().returns.toEqualTypeOf<() => void>();
  });
});

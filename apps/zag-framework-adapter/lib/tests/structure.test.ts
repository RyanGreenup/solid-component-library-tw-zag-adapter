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
  it("only vanilla.ts imports the Zag runtime", () => {
    expect.hasAssertions();

    const runtimes = new Set(["@zag-js/solid", "@zag-js/vanilla"]);
    const importers = [...sources]
      .filter(([, text]) =>
        captures(text, /(?:from|import) ["'](?<value>[^"']+)["']/gu).some(
          (name) => runtimes.has(name),
        ),
      )
      .map(([file]) => file);

    expect(importers).toStrictEqual(["vanilla.ts"]);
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

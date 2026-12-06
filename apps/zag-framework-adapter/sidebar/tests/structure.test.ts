/**
 * The seam, from the component's side: a component gets `createZag` from the
 * adapter library and its machine from that machine's own package. It never
 * imports a Zag runtime, so how machines are run stays the library's decision.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 5000 });

const src = path.join(import.meta.dirname, "..", "src");
const RUNTIMES = new Set(["@zag-js/core", "@zag-js/solid", "@zag-js/vanilla"]);

const files = await readdir(src, { recursive: true });
const texts = await Promise.all(
  files.map((file) => readFile(path.join(src, file), "utf8")),
);
const imports = texts.flatMap((text) =>
  [...text.matchAll(/(?:from|import) ["'](?<name>[^"']+)["']/gu)].map(
    (match) => match.groups?.["name"] ?? "",
  ),
);

describe("one seam", () => {
  it("no source file imports a Zag runtime", () => {
    expect.hasAssertions();
    expect(imports).not.toHaveLength(0);
    expect(imports.filter((name) => RUNTIMES.has(name))).toStrictEqual([]);
  });
});

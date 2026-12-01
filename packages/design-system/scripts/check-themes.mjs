// Enforce the styling contract on the theme files (see the README).
//
// A theme may style components through tokens, component properties and
// stable hooks only. This script fails when a selector in `themes/*.css`:
//
// - uses a class name, such as a Tailwind utility;
// - walks the document with `body >` or `html >`;
// - picks an element by position with `:nth-child` and its relatives;
// - matches the text of an `aria-label`;
// - styles a component outside the `theme-skin` layer.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "themes");

const BANNED = [
  [/(?:^|[\s>+~,(:])\.[A-Za-z_\\-]/u, "class selector"],
  [/(?:^|[\s,(])(?:body|html)\s*>/u, "document chain"],
  [/:nth-(?:last-)?(?:child|of-type)/u, "positional selector"],
  [/\[aria-label/u, "aria-label text"],
];

const failures = [];

for (const file of readdirSync(dir).filter((name) => name.endsWith(".css"))) {
  const source = readFileSync(join(dir, file), "utf8")
    // Blank the comments, and keep the line breaks for the line numbers
    .replaceAll(/\/\*[\s\S]*?\*\//gu, (comment) =>
      comment.replaceAll(/[^\n]/gu, " "),
    );
  // The preludes of the open blocks, innermost last
  const open = [];
  let start = 0;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === ";") {
      start = index + 1;
    } else if (char === "}") {
      open.pop();
      start = index + 1;
    } else if (char === "{") {
      const prelude = source
        .slice(start, index)
        .trim()
        .replaceAll(/\s+/gu, " ");
      const line = source.slice(0, index).split("\n").length;
      if (!prelude.startsWith("@")) {
        for (const [pattern, name] of BANNED) {
          if (pattern.test(prelude)) {
            failures.push(`${file}:${line}: ${name}: ${prelude}`);
          }
        }
        const isScope = prelude.startsWith(":root");
        const inSkin = open.some((entry) => entry === "@layer theme-skin");
        if (!isScope && !inSkin) {
          failures.push(
            `${file}:${line}: rule outside @layer theme-skin: ${prelude}`,
          );
        }
      }
      open.push(prelude);
      start = index + 1;
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(
    `\ncheck-themes: ${failures.length} selectors break the styling contract.`,
  );
  process.exit(1);
}
console.log("check-themes: the themes follow the styling contract");

// Assess a theme in the browser against the reference mail app.
//
//   node scripts/theme-probe.mjs --theme outlook
//   node scripts/theme-probe.mjs --theme strapi --shots /tmp/shots
//
// It prints two reports:
//
// 1. Selector matches. Every rule of the theme's skin (the `theme-skin`
//    layer) with the number of elements it matches in the target app. A rule
//    with no match is dead: the hook it names is not in the markup.
// 2. Landmarks. The computed styles of the same landmark in the reference app
//    and in the target app, side by side, with the rows that differ marked.
//
// Options:
//   --theme <name>      theme to apply as `data-theme` (default: outlook)
//   --target <url>      preview page of the mail app demo
//   --reference <url>   reference app; pass `none` to skip the comparison
//   --shots <dir>       also write `<theme>-target.png` and `-reference.png`
//   --all               list every skin selector, not only the dead ones
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values: options } = parseArgs({
  options: {
    all: { default: false, type: "boolean" },
    reference: { default: "http://localhost:3000/", type: "string" },
    shots: { type: "string" },
    target: {
      default: "http://localhost:3000/preview/example-email-client/Default",
      type: "string",
    },
    theme: { default: "outlook", type: "string" },
  },
});

// The same landmark in each app. The reference selectors follow the markup of
// the Next.js app; the target selectors are the hooks of the styling contract.
const LANDMARKS = [
  ["shell", "body > div:has(> header)", '[data-slot="app-shell"]'],
  ["header", "body > div > header", '[data-slot="app-header"]'],
  [
    "title",
    "body > div > header > div:first-child > span",
    '[data-slot="app-title"]',
  ],
  [
    "header button",
    'body > div > header button[aria-label="Settings"]',
    '[data-slot="app-header"] [aria-label="Settings"]',
  ],
  [
    "search",
    'body > div > header [data-slot="input"]',
    '[data-slot="app-header"] [data-slot="input-group"]',
  ],
  ["rail", 'nav[aria-label="Apps"]', '[data-slot="app-rail"]'],
  [
    "rail item, current",
    'nav[aria-label="Apps"] [aria-current="page"]',
    '[data-slot="app-rail"] [aria-current="page"]',
  ],
  [
    "rail item",
    'nav[aria-label="Apps"] button:not([aria-current])',
    '[data-slot="app-rail"] [data-button]:not([aria-current])',
  ],
  ["toolbar", '[role="toolbar"]', '[data-slot="toolbar"]'],
  [
    "toolbar primary",
    '[role="toolbar"] button:first-child',
    '[data-slot="toolbar"] [data-variant="default"]',
  ],
  [
    "toolbar action",
    '[role="toolbar"] [aria-label="Archive"]',
    '[data-slot="toolbar"] [aria-label="Archive"]',
  ],
  [
    "toolbar action icon",
    '[role="toolbar"] [aria-label="Archive"] svg',
    '[data-slot="toolbar"] [aria-label="Archive"] svg',
  ],
  [
    "nav section title",
    'nav[aria-label="Folders"] button[aria-expanded]',
    '[data-slot="nav"] [data-slot="collapsible-trigger"]',
  ],
  [
    "nav item, current",
    'nav[aria-label="Folders"] button[aria-current="page"]',
    '[data-slot="nav-item"][aria-current="page"]',
  ],
  [
    "nav item count",
    'nav[aria-label="Folders"] button[aria-current="page"] > span.tabular-nums',
    '[data-slot="nav-item"][aria-current="page"] [data-slot="nav-item-count"]',
  ],
  [
    "list pane",
    '[data-slot="resizable-panel"]:nth-child(3)',
    '[data-slot="resizable-panel"]:has(> [data-slot="mail-list"])',
  ],
  [
    "tab, selected",
    '[data-slot="tabs-trigger"][data-active]',
    '[data-slot="tabs-trigger"][data-selected]',
  ],
  [
    "group label",
    '[role="listbox"] > [role="group"] > div:first-child',
    '[data-slot="listbox-item-group-label"]',
  ],
  [
    "row, selected",
    '[role="option"][aria-selected="true"]',
    '[data-slot="listbox-item"][data-selected]',
  ],
  [
    "row, unread",
    '[role="option"][aria-selected="false"]:has(> span:empty)',
    '[data-slot="listbox-item"][data-unread]:not([data-selected]):not([data-flagged])',
  ],
  ["subject", '[data-slot="resizable-panel"] h1', '[data-slot="mail-subject"]'],
  [
    "message card",
    '[data-slot="resizable-panel"] article',
    '[data-slot="mail-message"]',
  ],
  [
    "sender avatar",
    'article [data-slot="avatar-fallback"]',
    '[data-slot="mail-message"] [data-slot="avatar-fallback"]',
  ],
  [
    "folder badge",
    '[data-slot="resizable-panel"] [data-slot="badge"]',
    '[data-slot="resizable-panel"] [data-slot="badge"]',
  ],
];

const PROPERTIES = [
  "backgroundColor",
  "color",
  "fontSize",
  "fontWeight",
  "height",
  "borderRadius",
  "boxShadow",
  "borderTopWidth",
  "borderBottomColor",
];

const open = async (browser, url, rowSelector) => {
  const page = await browser.newPage({
    colorScheme: "light",
    viewport: { height: 900, width: 1440 },
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate((theme) => {
    if (theme === "shadcn") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, options.theme);
  // Open a message so that the reading pane and the selected row exist
  try {
    await page.locator(rowSelector).first().click({ timeout: 10_000 });
  } catch {
    throw new Error(
      `No message row (${rowSelector}) at ${url}. Is the mail app served there, with the current markup?`,
    );
  }
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  return page;
};

const measure = (page, selectors) =>
  page.evaluate(
    ([list, properties]) =>
      list.map((selector) => {
        const element = document.querySelector(selector);
        if (element === null) {
          return null;
        }
        const style = getComputedStyle(element);
        return Object.fromEntries(
          properties.map((property) => [property, style[property]]),
        );
      }),
    [selectors, PROPERTIES],
  );

// Lists the skin rules of the active theme with their match counts. A state
// that cannot hold at rest (hover, focus, a pseudo-element) is cut from the
// selector first, so the count is for the element the rule would style.
const skinMatches = (page) =>
  page.evaluate((theme) => {
    const scope = `:root[data-theme="${theme}"]`;
    const found = [];
    const resolve = (parent, selector) =>
      selector
        .split(/,(?![^(]*\))/u)
        .map((part) => {
          const text = part.trim();
          if (parent === "") {
            return text;
          }
          return text.includes("&")
            ? text.replaceAll("&", parent)
            : `${parent} ${text}`;
        })
        .join(", ");
    const walk = (rules, parent, inSkin) => {
      for (const rule of rules) {
        if (rule instanceof CSSLayerBlockRule) {
          walk(rule.cssRules, parent, inSkin || rule.name === "theme-skin");
        } else if (rule instanceof CSSStyleRule) {
          const selector = resolve(parent, rule.selectorText);
          if (inSkin && rule.style.length > 0 && selector.includes(scope)) {
            found.push(selector);
          }
          // Nested rules of a rule with several selectors are not resolved:
          // the skins nest under the single theme scope only
          walk(rule.cssRules, selector, inSkin);
        } else if (rule.cssRules !== undefined) {
          walk(rule.cssRules, parent, inSkin);
        }
      }
    };
    for (const sheet of document.styleSheets) {
      walk(sheet.cssRules, "", false);
    }
    const atRest = (selector) =>
      selector
        .replaceAll(/::[a-z-]+/gu, "")
        .replaceAll(
          /:(?:hover|active|focus-visible|focus-within|focus|disabled)(?![a-z-])/gu,
          "",
        )
        .replaceAll(/:(?:is|not|where)\(\s*\)/gu, "")
        .replaceAll(/:is\(\s*,[^)]*\)|:is\([^)]*,\s*\)/gu, "");
    return [...new Set(found)].map((selector) => {
      const short = selector.replaceAll(scope, "").trim();
      try {
        return [short, document.querySelectorAll(atRest(selector)).length];
      } catch {
        return [short, -1];
      }
    });
  }, options.theme);

const browser = await chromium.launch();
const target = await open(browser, options.target, '[role="option"]');
const useReference = options.reference !== "none";
const reference = useReference
  ? await open(browser, options.reference, '[role="option"]')
  : undefined;

const matches = await skinMatches(target);
const dead = matches.filter(([, count]) => count === 0);
console.log(`# Theme probe: ${options.theme}\n`);
console.log(
  `## Skin selectors: ${matches.length} rules, ${dead.length} match nothing\n`,
);
for (const [selector, count] of options.all ? matches : dead) {
  console.log(`${String(count).padStart(4)}  ${selector}`);
}

const targetStyles = await measure(
  target,
  LANDMARKS.map(([, , selector]) => selector),
);
const referenceStyles =
  reference === undefined
    ? undefined
    : await measure(
        reference,
        LANDMARKS.map(([, selector]) => selector),
      );

console.log("\n## Landmarks\n");
let differences = 0;
for (const [index, [name]] of LANDMARKS.entries()) {
  const mine = targetStyles[index];
  const theirs = referenceStyles?.[index];
  if (mine === null || theirs === null) {
    console.log(
      `${name}: missing in ${mine === null ? "target" : "reference"}`,
    );
    continue;
  }
  for (const property of PROPERTIES) {
    if (theirs === undefined) {
      console.log(`${name} | ${property} | ${mine[property]}`);
    } else if (mine[property] !== theirs[property]) {
      differences += 1;
      console.log(
        `${name} | ${property} | reference ${theirs[property]} | target ${mine[property]}`,
      );
    }
  }
}
if (referenceStyles !== undefined) {
  console.log(
    `\n${differences} differences over ${LANDMARKS.length} landmarks and ${PROPERTIES.length} properties.`,
  );
}

if (options.shots !== undefined) {
  mkdirSync(options.shots, { recursive: true });
  await target.screenshot({
    path: join(options.shots, `${options.theme}-target.png`),
  });
  await reference?.screenshot({
    path: join(options.shots, `${options.theme}-reference.png`),
  });
}

await browser.close();

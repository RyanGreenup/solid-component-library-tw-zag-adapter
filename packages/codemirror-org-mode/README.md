# @ryangreenup/codemirror-org-mode

Org-style structural editing and outline folding for Markdown ATX headings in
CodeMirror 6.

```ts
import { orgMode } from "@ryangreenup/codemirror-org-mode";

const extensions = [orgMode()];
```

## Keys

| Key                                  | Action                                                  |
| ------------------------------------ | ------------------------------------------------------- |
| `Tab`                                | Cycle the subtree at the cursor: subtree, children, all |
| `Shift-Tab`                          | Cycle the whole buffer: overview, contents, all         |
| `Alt-Up` / `Alt-Down`                | Move the subtree past its previous or next sibling      |
| `Alt-Left` / `Alt-Right`             | Promote or demote the heading                           |
| `Alt-Shift-Left` / `Alt-Shift-Right` | Promote or demote the heading and its descendants       |
| `Alt-Enter`                          | Insert a sibling heading below the current line         |
| `Mod-Enter`                          | Insert a sibling heading after the current subtree      |

The structural keys only act on a heading line; elsewhere they fall through to
the rest of the keymap.

## Custom keymaps

The commands, the key tables (`ORG_KEYS`, `FOLD_CYCLE_KEYS`), and the individual
extensions are all exported, so a bespoke keymap can replace the bundled one:

```ts
import { codeFolding } from "@codemirror/language";
import { keymap } from "@codemirror/view";
import {
  markdownHeadingFold,
  orgMoveSubtreeUp,
  orgSections,
} from "@ryangreenup/codemirror-org-mode";

const extensions = [
  codeFolding(),
  orgSections(),
  markdownHeadingFold,
  keymap.of([{ key: "Ctrl-Up", run: orgMoveSubtreeUp }]),
];
```

Include `orgSections()` whenever the other pieces are used on their own: it
caches the parsed outline per document revision. The commands still work without
it, but then re-parse the document on every call.

## Working on this package

It exports its source (`./src/index.ts`) and has no build step.

```sh
pnpm run test         # vitest
pnpm run check-types  # tsgo --noEmit
pnpm run lint         # oxlint, type-aware
```

# @ryangreenup/codemirror-config

The reusable non-org CodeMirror 6 configuration used by the editors in this
workspace.

```ts
import { markdownEditorConfig } from "@ryangreenup/codemirror-config";

const extensions = [markdownEditorConfig()];
```

The defaults enable Markdown, stable token classes, Vim, line and fold gutters,
history, selection drawing, bracket matching, line wrapping, and the
CSS-variable theme.

## Working on this package

It exports its source (`./src/index.ts`) and has no build step.

```sh
pnpm run test         # vitest
pnpm run check-types  # tsgo --noEmit
pnpm run lint         # oxlint, type-aware
```

# @ryangreenup/codemirror-editor

A headless SolidJS wrapper for CodeMirror 6. It owns the editor lifecycle and
controlled-value synchronization; callers own every editing behavior through
ordinary CodeMirror extensions.

```tsx
import { markdownEditorConfig } from '@ryangreenup/codemirror-config'
import { CodeMirror } from '@ryangreenup/codemirror-editor'
import { orgMode } from '@ryangreenup/codemirror-org-mode'

const extensions = [markdownEditorConfig(), orgMode()]

<CodeMirror.Root
  extensions={extensions}
  value={source()}
  onValueChange={setSource}
>
  <div>Markdown source</div>
  <CodeMirror.Content class="editor-mount" />
</CodeMirror.Root>
```

`extensions` is reactive and defaults to an empty extension set. Reconfiguration
preserves the existing editor view, document, and selection. Both compound parts
render a `div` and forward normal div attributes and refs. `ariaLabel` labels
the editable content and defaults to `Code editor`. `readOnly` blocks user edits
without blocking the controlled `value`.

## Reaching the editor view

Some editing behavior is a command against a live view rather than an extension,
so `useCodeMirror` hands any descendant of `CodeMirror.Root` the mounted view.
The accessor holds `undefined` until `CodeMirror.Content` mounts, and
`undefined` again once it unmounts.

```tsx
import { setVim } from "@ryangreenup/codemirror-config";
import { useCodeMirror } from "@ryangreenup/codemirror-editor";

function VimToggle() {
  const { view } = useCodeMirror();
  return (
    <button
      onClick={() => {
        const v = view();
        if (v) setVim(v, true);
      }}
    >
      Vim mode
    </button>
  );
}
```

## External value changes

An external `value` change replaces only the range that differs: the text
between the common prefix and the common suffix of the old and the new document.
The selection, the scroll position and the folds outside that range survive.
`src/CodeMirror/code-mirror.browser.test.tsx` pins this with the test "keeps the
selection across an external value change".

The view is built one animation frame after the component settles, so
`useCodeMirror().view()` is `undefined` until then.

## Demos

The Storybook app mounts the editor with
[`@ryangreenup/codemirror-config`](../codemirror-config) and
[`@ryangreenup/codemirror-org-mode`](../codemirror-org-mode) under
`apps/storybook/web/src/stories/codemirror-editor`, ported from nov-14's
showcase demos. The demos point the `--cm-*` theme variables at the
`@ryangreenup/design-system` tokens, so the editor follows the active theme.
Upstream's `playground/` and Playwright suite were not vendored.

## Working on this package

It exports its source (`./src/index.ts`) and has no build step.

```sh
pnpm run test         # vitest, browser mode (component tests in src/)
pnpm run check-types  # tsgo --noEmit
pnpm run lint         # oxlint, type-aware
```

import type { Extension } from "@codemirror/state";

import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import {
  bracketMatching,
  codeFolding,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import {
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
} from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";

import { lineNumbersToggle } from "./line-numbers";
import { cssVariablesTheme } from "./themes/define-var-theme";
import { isVimOn, setVim, vimMode } from "./vim-toggle";

interface MarkdownEditorConfigOptions {
  disableVimOnTouch?: boolean;
  lineNumbers?: boolean;
  onVimModeChange?: (enabled: boolean) => void;
  theme?: Extension;
  vimMode?: boolean;
}

function touchVimFallback(
  options: Readonly<MarkdownEditorConfigOptions>,
): Extension {
  if (options.disableVimOnTouch === false) {
    return [];
  }

  return EditorView.domEventHandlers({
    touchstart: (_event, view) => {
      if (isVimOn(view)) {
        setVim(view, false);
        options.onVimModeChange?.(false);
      }
      return false;
    },
  });
}

/** The project's complete non-org Markdown editing configuration. */
function markdownEditorConfig(
  options: Readonly<MarkdownEditorConfigOptions> = {},
): Extension {
  return [
    options.theme ?? cssVariablesTheme,
    vimMode(options.vimMode ?? true),
    touchVimFallback(options),
    lineNumbersToggle(options.lineNumbers ?? true),
    drawSelection(),
    dropCursor(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    bracketMatching(),
    history(),
    indentOnInput(),
    codeFolding(),
    foldGutter(),
    markdown({ codeLanguages: languages }),
    syntaxHighlighting(classHighlighter),
    EditorView.lineWrapping,
    keymap.of([...defaultKeymap, ...historyKeymap, ...foldKeymap]),
  ];
}

export { markdownEditorConfig };
export type { MarkdownEditorConfigOptions };
export {
  color as oneDarkColors,
  oneDark,
  oneDarkHighlightStyle,
  oneDarkTheme,
} from "@codemirror/theme-one-dark";
export { setLineNumbers } from "./line-numbers";
export { cssVariablesTheme, defineVarTheme } from "./themes/define-var-theme";
export { CM_THEME_VAR_DEFAULTS } from "./themes/types";
export { isVimOn, setVim, toggleVim } from "./vim-toggle";
export type {
  CmThemeVarName,
  CmThemeVars,
  TagStyle,
  ThemeMap,
} from "./themes/types";

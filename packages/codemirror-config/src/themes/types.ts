import type { HighlightStyle } from "@codemirror/language";
import type { EditorView } from "@codemirror/view";

// type ThemeMap = { [selector: string]: StyleSpec; }
export type ThemeMap = Parameters<typeof EditorView.theme>[0];

/** Map used for Highlight Styles */
export type TagStyle = Parameters<typeof HighlightStyle.define>[0][number];

/**
 * Every colour the css-vars theme reads, mapped to the value CodeMirror's own light base theme
 * uses. The theme resolves each one as `var(<name>, <default>)`, so an editor with none of these
 * set looks stock.
 *
 * This is the single source of truth for the contract: the name and its default are written once
 * here, and {@link CmThemeVars} is derived from it so a consumer cannot misspell one. That matters
 * more than it looks. A misspelled custom property is inert -- CSS reports nothing, the declaration
 * is simply ignored, and the colour silently stays at its default.
 */
export const CM_THEME_VAR_DEFAULTS = {
  "--cm-bg": "transparent",
  "--cm-fg": "inherit",
  "--cm-caret": "black",
  "--cm-cursor": "black",
  "--cm-selection-bg": "#d9d9d9",
  "--cm-panel-bg": "#f5f5f5",
  "--cm-panel-fg": "black",
  "--cm-panel-border": "#ddd",
  "--cm-search-match-bg": "#ffff0054",
  "--cm-search-match-outline": "transparent",
  "--cm-search-match-selected-bg": "#ff6a0054",
  "--cm-active-line-bg": "#cceeff44",
  "--cm-selection-match-bg": "#99ff7780",
  "--cm-matching-bracket-bg": "#328c8252",
  "--cm-gutter-bg": "#f5f5f5",
  "--cm-gutter-fg": "#6c6c6c",
  "--cm-gutter-border": "#ddd",
  "--cm-active-line-gutter-bg": "#e2f2ff",
  "--cm-fold-bg": "#eee",
  "--cm-fold-fg": "#888",
  "--cm-fold-border": "#ddd",
  "--cm-tooltip-bg": "#f5f5f5",
  "--cm-tooltip-border": "#bbb",
  "--cm-autocomplete-selected-bg": "#d9d9d9",
  "--cm-autocomplete-selected-fg": "inherit",
} as const satisfies Record<`--cm-${string}`, string>;

/** The name of any variable the css-vars theme reads. */
export type CmThemeVarName = keyof typeof CM_THEME_VAR_DEFAULTS;

/**
 * A consumer's colour overrides. Set as many or as few as you like, on the editor or on any
 * ancestor of it.
 *
 * The values must reach your styling system as literal keys. A CSS-in-JS library that extracts
 * styles at build time (Panda, vanilla-extract) never runs your code, so a helper that builds this
 * object at runtime would emit nothing. Declare it and spread it:
 *
 * ```ts
 * const vars = {
 *   "--cm-gutter-bg": "var(--colors-bg-muted)",
 * } satisfies CmThemeVars;
 *
 * const content = css({ ...vars, flex: "1" });
 * ```
 */
export type CmThemeVars = Partial<Record<CmThemeVarName, string>>;

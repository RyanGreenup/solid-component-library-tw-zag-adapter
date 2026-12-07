import type { Extension } from "@codemirror/state";

import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";

import type { CmThemeVarName, CmThemeVars, TagStyle, ThemeMap } from "./types";

import { CM_THEME_VAR_DEFAULTS } from "./types";

/** The parts of the editable surface itself: text, cursor, selection and active line. */
function editorSurfaceSpec(
  resolve: (name: CmThemeVarName) => string,
): ThemeMap {
  return {
    "&": {
      color: resolve("--cm-fg"),
      backgroundColor: resolve("--cm-bg"),
    },

    ".cm-content": {
      caretColor: resolve("--cm-caret"),
    },

    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: resolve("--cm-cursor"),
    },

    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      { backgroundColor: resolve("--cm-selection-bg") },
  };
}

/** The chrome CodeMirror draws around the surface: panels, gutters, folds and tooltips. */
function editorChromeSpec(resolve: (name: CmThemeVarName) => string): ThemeMap {
  return {
    ".cm-panels": {
      backgroundColor: resolve("--cm-panel-bg"),
      color: resolve("--cm-panel-fg"),
    },
    ".cm-panels.cm-panels-top": {
      borderBottom: `1px solid ${resolve("--cm-panel-border")}`,
    },
    ".cm-panels.cm-panels-bottom": {
      borderTop: `1px solid ${resolve("--cm-panel-border")}`,
    },

    ".cm-searchMatch": {
      backgroundColor: resolve("--cm-search-match-bg"),
      outline: `1px solid ${resolve("--cm-search-match-outline")}`,
    },
    ".cm-searchMatch.cm-searchMatch-selected": {
      backgroundColor: resolve("--cm-search-match-selected-bg"),
    },

    ".cm-activeLine": {
      backgroundColor: resolve("--cm-active-line-bg"),
    },
    ".cm-selectionMatch": {
      backgroundColor: resolve("--cm-selection-match-bg"),
    },

    "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": {
      backgroundColor: resolve("--cm-matching-bracket-bg"),
    },

    ".cm-gutters": {
      backgroundColor: resolve("--cm-gutter-bg"),
      color: resolve("--cm-gutter-fg"),
      // Matches the base theme's own shorthand, which zeroes every side and
      // then re-adds a single edge through `.cm-gutters-before/-after`. A
      // width other than 0 here would box the gutter in on all four sides.
      border: `0px solid ${resolve("--cm-gutter-border")}`,
    },

    ".cm-activeLineGutter": {
      backgroundColor: resolve("--cm-active-line-gutter-bg"),
    },

    ".cm-foldPlaceholder": {
      backgroundColor: resolve("--cm-fold-bg"),
      border: `1px solid ${resolve("--cm-fold-border")}`,
      color: resolve("--cm-fold-fg"),
    },

    ".cm-tooltip": {
      border: `1px solid ${resolve("--cm-tooltip-border")}`,
      backgroundColor: resolve("--cm-tooltip-bg"),
    },
    ".cm-tooltip .cm-tooltip-arrow:before": {
      borderTopColor: resolve("--cm-tooltip-border"),
      borderBottomColor: resolve("--cm-tooltip-border"),
    },
    ".cm-tooltip .cm-tooltip-arrow:after": {
      borderTopColor: resolve("--cm-tooltip-bg"),
      borderBottomColor: resolve("--cm-tooltip-bg"),
    },
    ".cm-tooltip-autocomplete": {
      "& > ul > li[aria-selected]": {
        backgroundColor: resolve("--cm-autocomplete-selected-bg"),
        color: resolve("--cm-autocomplete-selected-fg"),
      },
    },
  };
}

/** Every part the theme colours, read through `resolve`. */
function varThemeSpec(resolve: (name: CmThemeVarName) => string): ThemeMap {
  return { ...editorSurfaceSpec(resolve), ...editorChromeSpec(resolve) };
}

/**
 * Builds a theme extension in which every colour is read from a custom property.
 *
 * CodeMirror injects its base theme into a plain stylesheet at runtime, and unlayered CSS outranks
 * anything written in a cascade layer no matter how specific it is. A consumer using Panda,
 * Tailwind or any layered CSS therefore cannot restyle these parts from the outside: the rules are
 * generated, match the element, and still lose. A theme extension is the supported way in.
 *
 * Every value resolves as `var(<name>, <default>)`. `defaults` supplies those fallbacks, so the
 * same theme shape serves two jobs:
 *
 * ```ts
 * // stock CodeMirror colours, themeable from any stylesheet
 * defineVarTheme();
 *
 * // a design system's colours, still themeable from any stylesheet
 * defineVarTheme({ "--cm-gutter-bg": token.var("colors.bg.muted") });
 * ```
 *
 * Anything left out keeps CodeMirror's own default, so a caller only names the parts it cares
 * about.
 *
 * Passing a `var()` reference as a default is what makes one static theme cover both colour
 * schemes: the reference resolves at use time, so flipping a `.dark` class re-points it with no
 * extension to rebuild or reconfigure.
 *
 * The variables are only ever read here, never declared. A default declared on the editor root
 * would sit closer to the element than a consumer's value on an ancestor and quietly win, breaking
 * the usual way of setting these: on a wrapper.
 *
 * The result is an ordinary CodeMirror theme, per https://codemirror.net/examples/styling/: an
 * `EditorView.theme(...)` extension, optionally paired with a
 * `syntaxHighlighting(HighlightStyle...)` when `options.style` names tag styles. Compose it with
 * other extensions as usual.
 */
export function defineVarTheme(
  defaults: CmThemeVars = {},
  options: { overrides?: ThemeMap; style?: TagStyle[]; dark?: boolean } = {},
): Extension {
  const fallbacks = { ...CM_THEME_VAR_DEFAULTS, ...defaults };
  const v = (name: CmThemeVarName): string =>
    `var(${name}, ${fallbacks[name]})`;

  const spec = varThemeSpec(v);

  const theme = EditorView.theme(
    { ...spec, ...options.overrides },
    { dark: options.dark ?? false },
  );

  // Chrome only by default: syntax stays with whichever highlighter the editor
  // already installs, unless the caller supplies tag styles of its own.
  const style = options.style ?? [];
  return style.length > 0
    ? [theme, syntaxHighlighting(HighlightStyle.define(style))]
    : theme;
}

/**
 * The neutral default: stock CodeMirror colours, every one of them themeable from any stylesheet
 * through the `--cm-*` variables.
 *
 * An editor given no theme looks exactly as CodeMirror ships, and a consumer can recolour any part
 * without writing JavaScript or depending on CodeMirror.
 */
export const cssVariablesTheme: Extension = defineVarTheme();

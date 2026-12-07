import type { Command } from "@codemirror/view";

import {
  foldAll,
  foldCode,
  toggleFold,
  unfoldAll,
  unfoldCode,
} from "@codemirror/language";
import { Vim } from "@replit/codemirror-vim";

import { VIM_FOLD_KEYS } from "./keybindings";

interface Cm5Adapter {
  cm6: Parameters<Command>[0];
}

/**
 * Vim's fold keys. @replit/codemirror-vim ships none of them (only the zz/zt/zb scroll actions), so
 * without these mappings zc, zo, za, zM and zR are silently dead in vim mode while the same folds
 * work fine through the fold gutter and Tab cycling.
 *
 * Zm/zr are approximations: real vim adjusts 'foldlevel' one step at a time, a concept CodeMirror's
 * folding has no equivalent for, so they fold and unfold everything like zM/zR. That matches how
 * other editors' vim emulations (e.g. VSCodeVim) treat them.
 */
const FOLD_ACTIONS: readonly { keys: string; name: string; run: Command }[] = [
  { keys: VIM_FOLD_KEYS.foldCurrent, name: "foldCurrent", run: foldCode },
  { keys: VIM_FOLD_KEYS.unfoldCurrent, name: "unfoldCurrent", run: unfoldCode },
  {
    keys: VIM_FOLD_KEYS.toggleFoldCurrent,
    name: "toggleFoldCurrent",
    run: toggleFold,
  },
  { keys: VIM_FOLD_KEYS.foldAllDeep, name: "foldAllDeep", run: foldAll },
  { keys: VIM_FOLD_KEYS.foldMore, name: "foldMore", run: foldAll },
  { keys: VIM_FOLD_KEYS.unfoldAllDeep, name: "unfoldAllDeep", run: unfoldAll },
  { keys: VIM_FOLD_KEYS.foldLess, name: "foldLess", run: unfoldAll },
];

let registered = false;

/**
 * Registers the fold mappings on the vim plugin's global keymap. Idempotent; call it wherever the
 * vim extension is created.
 */
export function registerVimFoldKeys(): void {
  if (registered) {
    return;
  }
  registered = true;
  for (const { keys, name, run } of FOLD_ACTIONS) {
    Vim.defineAction(name, (cm: Cm5Adapter) => {
      run(cm.cm6);
    });
    Vim.mapCommand(keys, "action", name, {}, {});
  }
}

import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

import { Compartment } from "@codemirror/state";
import { vim } from "@replit/codemirror-vim";

import { registerVimFoldKeys } from "./vim-fold";

registerVimFoldKeys();

const vimCompartment = new Compartment();
const vimExtension: Extension = vim();

/** The Vim extension, in a compartment so {@link setVim} can turn it on and off later. */
export function vimMode(initiallyOn = false): Extension {
  return vimCompartment.of(initiallyOn ? vimExtension : []);
}

/** Whether Vim is currently configured on `view`. */
export function isVimOn(view: EditorView): boolean {
  return vimCompartment.get(view.state) === vimExtension;
}

/** Turns Vim on or off on a mounted view, keeping its document and selection. */
export function setVim(view: EditorView, on: boolean): void {
  view.dispatch({
    effects: vimCompartment.reconfigure(on ? vimExtension : []),
  });
}

/** Flips Vim on `view`. Always returns `true`, so it can serve as a CodeMirror command. */
export function toggleVim(view: EditorView): boolean {
  setVim(view, !isVimOn(view));
  return true;
}

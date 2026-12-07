import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

import { Compartment } from "@codemirror/state";
import { lineNumbers } from "@codemirror/view";

const gutterCompartment = new Compartment();

/** The gutter extension, in a compartment so {@link setLineNumbers} can swap it later. */
export function lineNumbersToggle(initiallyOn: boolean): Extension {
  return gutterCompartment.of(initiallyOn ? lineNumbers() : []);
}

/** Shows or hides the line-number gutter on a mounted view. */
export function setLineNumbers(view: EditorView, on: boolean): void {
  view.dispatch({
    effects: gutterCompartment.reconfigure(on ? lineNumbers() : []),
  });
}

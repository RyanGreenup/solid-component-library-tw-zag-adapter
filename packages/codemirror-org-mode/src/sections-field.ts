import type { EditorState, Extension } from "@codemirror/state";

import { StateField } from "@codemirror/state";

import type { Section } from "./headings";

import { parseSections } from "./headings";

/**
 * Cached section list, recomputed only when the document changes.
 *
 * Every heading lookup needs the whole outline, and CodeMirror asks the fold service once per line
 * it renders. Without this cache each viewport update would rescan the document once per visible
 * line.
 */
const sectionsField = StateField.define<Section[]>({
  create: (state) => parseSections(state),
  update: (value, tr) => (tr.docChanged ? parseSections(tr.state) : value),
});

/**
 * Sections for `state`: from the cache when {@link orgSections} is installed, and by a direct parse
 * otherwise, so the commands stay usable standalone.
 */
export function sectionsOf(state: EditorState): Section[] {
  return state.field(sectionsField, false) ?? parseSections(state);
}

/** The state field that keeps the parsed sections in step with the document. */
export function orgSections(): Extension {
  return sectionsField;
}

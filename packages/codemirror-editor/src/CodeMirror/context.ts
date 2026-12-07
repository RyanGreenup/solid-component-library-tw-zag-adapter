import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { Accessor } from "solid-js";

import { createContext, useContext } from "solid-js";

/** Editor state shared from `CodeMirror.Root` down to the compound parts. */
export interface CodeMirrorContextValue {
  ariaLabel: Accessor<string>;
  extensions: Accessor<Extension | undefined>;
  onValueChange: (value: string) => void;
  readOnly: Accessor<boolean>;
  /** Publishes the mounted view, and clears it again when the content unmounts. */
  setView: (view: EditorView | undefined) => void;
  value: Accessor<string>;
  view: Accessor<EditorView | undefined>;
}

/** The part of the root context that consumers outside this package may read. */
export interface UseCodeMirrorResult {
  /** The mounted view, or `undefined` until `CodeMirror.Content` has mounted. */
  view: Accessor<EditorView | undefined>;
}

/**
 * Default-less, so `useContext` throws `ContextNotFoundError` when a part is
 * used outside `CodeMirror.Root`.
 */
export const CodeMirrorContext = createContext<CodeMirrorContextValue>();

/**
 * Reaches the mounted `EditorView` from anywhere inside a `CodeMirror.Root`, which is how commands
 * that act on a live view (vim mode, gutters, folding) are driven. The accessor holds `undefined`
 * until `CodeMirror.Content` mounts, and `undefined` again once it unmounts.
 *
 * @throws If called outside a `CodeMirror.Root`.
 */
export function useCodeMirror(): UseCodeMirrorResult {
  const context = useContext(CodeMirrorContext);
  return { view: context.view };
}

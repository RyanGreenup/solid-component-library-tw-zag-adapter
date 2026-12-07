import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { JSX } from "@solidjs/web";

import { createSignal, omit } from "solid-js";

import type { CodeMirrorContextValue } from "./context";

import { CodeMirrorContext } from "./context";

const DEFAULT_ARIA_LABEL = "Code editor";

export interface CodeMirrorRootProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** Accessible name for the editable content. Defaults to `Code editor`. */
  ariaLabel?: string;
  children: JSX.Element;
  /** Reactive CodeMirror extensions. Reconfiguring preserves the document and selection. */
  extensions?: Extension;
  /** Called with the new document whenever the user edits it, but not when `value` changes. */
  onValueChange: (value: string) => void;
  /** Blocks user edits while still following `value`. Defaults to `false`. */
  readOnly?: boolean;
  /** The controlled document. */
  value: string;
}

/**
 * Provides editor state to the compound parts and renders the outer element. Unrecognised props are
 * forwarded to the underlying `div`.
 */
export function CodeMirrorRoot(
  props: Readonly<CodeMirrorRootProps>,
): JSX.Element {
  const divProps = omit(
    props,
    "ariaLabel",
    "children",
    "extensions",
    "onValueChange",
    "readOnly",
    "value",
  );

  // The root owns the view so that any descendant, not just Content, can reach it.
  const [view, storeView] = createSignal<EditorView>();

  const context: CodeMirrorContextValue = {
    ariaLabel: () => props.ariaLabel ?? DEFAULT_ARIA_LABEL,
    extensions: () => props.extensions,
    onValueChange: (value) => {
      props.onValueChange(value);
    },
    readOnly: () => props.readOnly ?? false,
    setView: (next) => {
      storeView(() => next);
    },
    value: () => props.value,
    view,
  };

  return (
    <CodeMirrorContext value={context}>
      <div {...divProps} data-part="root" data-scope="codemirror">
        {props.children}
      </div>
    </CodeMirrorContext>
  );
}

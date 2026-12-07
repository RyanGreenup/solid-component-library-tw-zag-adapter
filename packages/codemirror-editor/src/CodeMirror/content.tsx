import type { Extension } from "@codemirror/state";
import type { ViewUpdate } from "@codemirror/view";
import type { JSX } from "@solidjs/web";

import { Annotation, Compartment, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { createEffect, omit, onSettled, useContext } from "solid-js";

import type { CodeMirrorContextValue } from "./context";

import { CodeMirrorContext } from "./context";

const EMPTY_EXTENSIONS: Extension = [];

/**
 * The smallest single replacement that turns `current` into `next`: the text between their common
 * prefix and common suffix. Returns `undefined` when the two are equal.
 *
 * Replacing only this range, and not the whole document, lets CodeMirror keep the selection, the
 * scroll position and the folds that lie outside it.
 */
function changedRange(
  current: string,
  next: string,
): { from: number; to: number; insert: string } | undefined {
  if (current === next) {
    return undefined;
  }
  const shorter = Math.min(current.length, next.length);
  let from = 0;
  while (from < shorter && current[from] === next[from]) {
    from += 1;
  }
  let currentEnd = current.length;
  let nextEnd = next.length;
  while (
    currentEnd > from &&
    nextEnd > from &&
    current[currentEnd - 1] === next[nextEnd - 1]
  ) {
    currentEnd -= 1;
    nextEnd -= 1;
  }
  return { from, to: currentEnd, insert: next.slice(from, nextEnd) };
}

/**
 * Tags the transactions this component dispatches to mirror the controlled `value` prop, so the
 * update listener does not echo them back to the caller as if the user had typed them.
 */
const ExternalValue = Annotation.define<true>();

/** Whether `update` carries this component's own mirror of the `value` prop. */
function isExternalValue(update: Readonly<ViewUpdate>): boolean {
  return update.transactions.some(
    (transaction) => transaction.annotation(ExternalValue) === true,
  );
}

type CodeMirrorContentProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
>;

/** The label extension for the editable element, rebuilt whenever the label changes. */
function labelExtension(ariaLabel: string): Extension {
  return EditorView.contentAttributes.of({ "aria-label": ariaLabel });
}

/**
 * Both facets are needed: `EditorState.readOnly` is what commands consult before editing, and
 * `EditorView.editable` is what removes the caret and stops the browser editing the DOM. Neither
 * rejects transactions, so the controlled `value` still flows in while the editor is read-only.
 */
function readOnlyExtension(readOnly: boolean): Extension {
  return readOnly
    ? [EditorState.readOnly.of(true), EditorView.editable.of(false)]
    : EMPTY_EXTENSIONS;
}

/**
 * Reports the user's edits, and only the user's: a document change this component made to follow
 * the `value` prop carries the {@link ExternalValue} annotation and is skipped.
 */
function reportUserEdits(context: CodeMirrorContextValue): Extension {
  return EditorView.updateListener.of((update) => {
    if (update.docChanged && !isExternalValue(update)) {
      context.onValueChange(update.state.doc.toString());
    }
  });
}

/**
 * The label and read-only extensions are rebuilt on every read, so their compartment contents can
 * never be compared by identity. The values the view was last given are kept here instead.
 */
interface AppliedValues {
  ariaLabel?: string;
  readOnly?: boolean;
}

interface ViewSync {
  applied: AppliedValues;
  callerExtensions: Compartment;
  contentAttributes: Compartment;
  context: CodeMirrorContextValue;
  nextCallerExtensions: () => Extension;
  readOnly: Compartment;
}

/** Builds the view in `parent` from the current props, and records the values it was given. */
function buildView(sync: Readonly<ViewSync>, parent: HTMLElement): EditorView {
  const ariaLabel = sync.context.ariaLabel();
  const isReadOnly = sync.context.readOnly();
  sync.applied.ariaLabel = ariaLabel;
  sync.applied.readOnly = isReadOnly;
  const extensions = [
    sync.callerExtensions.of(sync.nextCallerExtensions()),
    sync.contentAttributes.of(labelExtension(ariaLabel)),
    sync.readOnly.of(readOnlyExtension(isReadOnly)),
    reportUserEdits(sync.context),
  ];
  const state = EditorState.create({ doc: sync.context.value(), extensions });
  return new EditorView({ parent, state });
}

/**
 * Tracks the controlled value, the caller's extensions, the label and the read-only flag, and
 * pushes each one into the mounted view. Each is its own effect, so a change to one never
 * reconfigures the others. Every effect also reads the view, so it runs again when the view mounts.
 */
function syncViewWithProps(sync: Readonly<ViewSync>): void {
  const { applied, context } = sync;

  createEffect(
    () => ({ editorView: context.view(), value: context.value() }),
    ({ editorView, value }) => {
      if (!editorView) {
        return;
      }
      const changes = changedRange(editorView.state.doc.toString(), value);
      if (changes) {
        editorView.dispatch({ annotations: ExternalValue.of(true), changes });
      }
    },
  );

  createEffect(
    () => ({
      editorView: context.view(),
      extensions: sync.nextCallerExtensions(),
    }),
    ({ editorView, extensions }) => {
      if (
        editorView &&
        sync.callerExtensions.get(editorView.state) !== extensions
      ) {
        editorView.dispatch({
          effects: sync.callerExtensions.reconfigure(extensions),
        });
      }
    },
  );

  createEffect(
    () => ({ ariaLabel: context.ariaLabel(), editorView: context.view() }),
    ({ ariaLabel, editorView }) => {
      if (editorView && ariaLabel !== applied.ariaLabel) {
        applied.ariaLabel = ariaLabel;
        const label = labelExtension(ariaLabel);
        editorView.dispatch({
          effects: sync.contentAttributes.reconfigure(label),
        });
      }
    },
  );

  createEffect(
    () => ({ editorView: context.view(), isReadOnly: context.readOnly() }),
    ({ editorView, isReadOnly }) => {
      if (editorView && isReadOnly !== applied.readOnly) {
        applied.readOnly = isReadOnly;
        const extension = readOnlyExtension(isReadOnly);
        editorView.dispatch({ effects: sync.readOnly.reconfigure(extension) });
      }
    },
  );
}

/**
 * Renders the mount point for the CodeMirror view and keeps it in sync with the surrounding
 * `CodeMirror.Root`. Must be used inside a `CodeMirror.Root`.
 */
export function CodeMirrorContent(
  props: Readonly<CodeMirrorContentProps>,
): JSX.Element {
  const context = useContext(CodeMirrorContext);
  const divProps = omit(props, "ref");

  let mountElement!: HTMLDivElement;

  // Each concern gets its own compartment so that relabelling or toggling read-only never rebuilds
  // the caller's (potentially expensive) extension set.
  const sync: ViewSync = {
    applied: {},
    callerExtensions: new Compartment(),
    contentAttributes: new Compartment(),
    context,
    nextCallerExtensions: () => context.extensions() ?? EMPTY_EXTENSIONS,
    readOnly: new Compartment(),
  };

  // The view is built one frame after the component has settled. CodeMirror measures the page as
  // it mounts, so building it during the settle would hold up the first paint of everything else.
  onSettled(() => {
    // oxlint-disable-next-line solid-js-custom/init-declarations -- assigned in the frame callback
    let editorView: EditorView | undefined;
    const frame = requestAnimationFrame(() => {
      editorView = buildView(sync, mountElement);
      context.setView(editorView);
    });

    return () => {
      cancelAnimationFrame(frame);
      if (editorView) {
        editorView.destroy();
        // Clearing the signal keeps consumers of `useCodeMirror` from holding a destroyed view.
        context.setView(undefined);
      }
    };
  });

  syncViewWithProps(sync);

  return (
    <div
      {...divProps}
      data-part="content"
      data-scope="codemirror"
      ref={[
        (element: HTMLDivElement) => {
          mountElement = element;
        },
        props.ref,
      ]}
    />
  );
}

export type { CodeMirrorContentProps };

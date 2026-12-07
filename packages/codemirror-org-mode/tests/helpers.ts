import type { Extension } from "@codemirror/state";

import { EditorState } from "@codemirror/state";

/** An editor state over `doc`, with the cursor at `anchor`. */
export function state(
  doc: string,
  anchor = 0,
  extensions: Extension = [],
): EditorState {
  return EditorState.create({ doc, extensions, selection: { anchor } });
}

/**
 * Index into `list`, failing loudly rather than handing a test `undefined`.
 * `noUncheckedIndexedAccess` is on, and a test that indexes past the end has a broken fixture, so
 * throwing here beats a narrowing dance at every call site.
 */
export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) {
    throw new Error(
      `No element at index ${String(index)} (length ${String(list.length)})`,
    );
  }
  return item;
}

/**
 * Unwrap a value the fixture guarantees is present. Tests that index or transform a fixture should
 * fail loudly here rather than branch on `null`.
 */
export function required<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw new Error("Expected a value, got none");
  }
  return value;
}

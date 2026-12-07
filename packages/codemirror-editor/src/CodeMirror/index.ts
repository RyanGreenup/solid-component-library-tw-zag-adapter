import { CodeMirrorContent } from "./content";
import { CodeMirrorRoot } from "./root";

/** Compound component namespace: `CodeMirror.Root` wraps one `CodeMirror.Content`. */
export const CodeMirror = {
  Content: CodeMirrorContent,
  Root: CodeMirrorRoot,
} as const;

export type { CodeMirrorContentProps } from "./content";
export { useCodeMirror } from "./context";
export type { UseCodeMirrorResult } from "./context";
export type { CodeMirrorRootProps } from "./root";

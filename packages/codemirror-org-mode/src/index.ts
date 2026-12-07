import type { Extension } from "@codemirror/state";

import { codeFolding } from "@codemirror/language";
import { Prec } from "@codemirror/state";
import { keymap } from "@codemirror/view";

import { cycleGlobalFold, cycleLocalFold, foldCycleState } from "./fold-cycle";
import { FOLD_CYCLE_KEYS } from "./keybindings";
import { markdownHeadingFold } from "./markdown-fold";
import { orgKeybindings } from "./org-keybindings";
import { orgSections } from "./sections-field";

const foldCycleKeymap = Prec.highest(
  keymap.of([
    { key: FOLD_CYCLE_KEYS.cycleGlobal, run: cycleGlobalFold },
    { key: FOLD_CYCLE_KEYS.cycleLocal, run: cycleLocalFold },
  ]),
);

/** Complete org-style structural editing and outline-folding extension. */
export function orgMode(): Extension {
  return [
    codeFolding(),
    orgSections(),
    markdownHeadingFold,
    foldCycleState(),
    foldCycleKeymap,
    orgKeybindings(),
  ];
}

export type { GlobalPhase } from "./fold-cycle";
export { cycleGlobalFold, cycleLocalFold, foldCycleState } from "./fold-cycle";
export type { Section } from "./headings";
export { headingAt, parseSections } from "./headings";
export { FOLD_CYCLE_KEYS, ORG_KEYS } from "./keybindings";
export { markdownHeadingFold } from "./markdown-fold";
export {
  orgDemoteHeading,
  orgDemoteSubtree,
  orgInsertHeading,
  orgInsertHeadingAfter,
  orgKeybindings,
  orgMoveSubtreeDown,
  orgMoveSubtreeUp,
  orgPromoteHeading,
  orgPromoteSubtree,
} from "./org-keybindings";
export { orgSections, sectionsOf } from "./sections-field";

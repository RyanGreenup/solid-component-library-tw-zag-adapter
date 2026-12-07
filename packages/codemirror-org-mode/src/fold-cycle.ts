import type { EditorState, Extension } from "@codemirror/state";
import type { Command, EditorView } from "@codemirror/view";

import { foldedRanges, foldEffect, unfoldEffect } from "@codemirror/language";
import { StateEffect, StateField } from "@codemirror/state";

import type { Section } from "./headings";

import { directChildren, headingAt, topLevel } from "./headings";
import { sectionsOf } from "./sections-field";

interface Range {
  from: number;
  to: number;
}

type SubtreeState = "folded" | "partial" | "shown";

/**
 * Org's global cycle: collapse to top-level headings, then to every heading, then show the whole
 * document again.
 */
const GLOBAL_PHASES = ["overview", "contents", "showAll"] as const;
type GlobalPhase = (typeof GLOBAL_PHASES)[number];

const EMPTY = 0;
const DOC_START = 0;
const NEXT = 1;

function nextPhase(phase: GlobalPhase): GlobalPhase {
  // The modulo keeps the index inside the tuple; the fallback is only there to
  // satisfy noUncheckedIndexedAccess.
  return (
    GLOBAL_PHASES[
      (GLOBAL_PHASES.indexOf(phase) + NEXT) % GLOBAL_PHASES.length
    ] ?? GLOBAL_PHASES[0]
  );
}

/** Clear every fold inside `region`, then apply `ranges`, as one effect list. */
function foldReplacementEffects(
  state: EditorState,
  region: Range,
  ranges: Range[],
): StateEffect<Range>[] {
  const effects: StateEffect<Range>[] = [];
  foldedRanges(state).between(region.from, region.to, (from, to) => {
    effects.push(unfoldEffect.of({ from, to }));
  });
  for (const rng of ranges) {
    if (rng.to > rng.from) {
      effects.push(foldEffect.of({ from: rng.from, to: rng.to }));
    }
  }
  return effects;
}

function setFoldsIn(view: EditorView, region: Range, ranges: Range[]): void {
  const effects = foldReplacementEffects(view.state, region, ranges);
  if (effects.length > EMPTY) {
    view.dispatch({ effects });
  }
}

const advanceGlobalPhase = StateEffect.define<GlobalPhase>();

const globalPhase = StateField.define<GlobalPhase>({
  create: () => "showAll",
  update(value, tr) {
    for (const eff of tr.effects) {
      if (eff.is(advanceGlobalPhase)) {
        return eff.value;
      }
    }
    return value;
  },
});

function wholeSubtreeFolds(sections: Section[], level: number): Range[] {
  return sections
    .filter((sec) => sec.level === level)
    .map((sec) => ({ from: sec.headingTo, to: sec.sectionEnd }));
}

function bodyOnlyFolds(sections: Section[]): Range[] {
  return sections.map((sec) => ({ from: sec.headingTo, to: sec.bodyEnd }));
}

/** The ranges the global cycle folds in `phase`: whole subtrees, bodies only, or none. */
function rangesForPhase(sections: Section[], phase: GlobalPhase): Range[] {
  if (phase === "overview") {
    return wholeSubtreeFolds(sections, topLevel(sections));
  }
  if (phase === "contents") {
    return bodyOnlyFolds(sections);
  }
  return [];
}

const cycleGlobalFold: Command = (view) => {
  const sections = sectionsOf(view.state);
  if (sections.length === EMPTY) {
    return false;
  }

  const phase = nextPhase(view.state.field(globalPhase));
  const region = { from: DOC_START, to: view.state.doc.length };
  const effects = foldReplacementEffects(
    view.state,
    region,
    rangesForPhase(sections, phase),
  );
  view.dispatch({ effects: [...effects, advanceGlobalPhase.of(phase)] });
  return true;
};

/** Whether `here` is folded whole, partly folded, or fully shown. */
function subtreeFoldState(state: EditorState, here: Section): SubtreeState {
  const folds: Range[] = [];
  foldedRanges(state).between(here.headingFrom, here.sectionEnd, (from, to) => {
    folds.push({ from, to });
  });
  if (
    folds.some(
      (fold) => fold.from === here.headingTo && fold.to >= here.sectionEnd,
    )
  ) {
    return "folded";
  }
  return folds.length > EMPTY ? "partial" : "shown";
}

// Org's CHILDREN view hides the entry's own body and shows each direct child
// as a folded whole subtree, so grandchildren stay hidden.
function childrenViewFolds(sections: Section[], here: Section): Range[] {
  const children = directChildren(sections, here);
  const folds: Range[] = children.map((sec) => ({
    from: sec.headingTo,
    to: sec.sectionEnd,
  }));
  if (here.bodyEnd > here.headingTo) {
    folds.unshift({ from: here.headingTo, to: here.bodyEnd });
  }
  return folds;
}

// Transition table for org-cycle on a headline: shown -> FOLDED; folded ->
// CHILDREN, or fully shown when the entry has no child headings; anything
// else (partial/CHILDREN) -> SUBTREE with everything shown.
/** The ranges the next local cycle step folds, given what is folded now. */
function localCycleRanges(
  state: EditorState,
  sections: Section[],
  here: Section,
): Range[] {
  const current = subtreeFoldState(state, here);
  if (current === "shown") {
    return [{ from: here.headingTo, to: here.sectionEnd }];
  }
  if (current === "folded" && directChildren(sections, here).length > EMPTY) {
    return childrenViewFolds(sections, here);
  }
  return [];
}

const cycleLocalFold: Command = (view) => {
  const sections = sectionsOf(view.state);
  const here = headingAt(sections, view.state.selection.main.head);
  if (!here) {
    return false;
  }

  const region = { from: here.headingFrom, to: here.sectionEnd };
  setFoldsIn(view, region, localCycleRanges(view.state, sections, here));
  return true;
};

/** The state field that remembers which global phase the next Shift-Tab advances to. */
function foldCycleState(): Extension {
  return globalPhase;
}

export {
  cycleGlobalFold,
  cycleLocalFold,
  foldCycleState,
  localCycleRanges,
  rangesForPhase,
  subtreeFoldState,
};
export type { GlobalPhase };

import type {
  EditorState,
  Extension,
  TransactionSpec,
} from "@codemirror/state";
import type { Command, EditorView } from "@codemirror/view";

// oxlint-disable unicorn/no-null -- Heading lookup mirrors the `null` convention of the cm helpers.
import { Prec } from "@codemirror/state";
import { keymap } from "@codemirror/view";

import type { Section } from "./headings";

import { headingAt } from "./headings";
import { ORG_KEYS } from "./keybindings";
import { sectionsOf } from "./sections-field";
import {
  demoteHeading,
  demoteSubtree,
  insertHeadingAfterSubtree,
  insertHeadingBelow,
  moveSubtreeDown,
  moveSubtreeUp,
  promoteHeading,
  promoteSubtree,
} from "./transforms";

interface HeadingContext {
  here: Section;
  sections: Section[];
}

function headingContext(state: EditorState): HeadingContext | null {
  const sections = sectionsOf(state);
  const here = headingAt(sections, state.selection.main.head);
  return here ? { here, sections } : null;
}

// Off a heading line the key falls through (vim, default keymap). On a
// heading line the key is always consumed, even when the transform is a
// no-op (org signals an error there instead of editing text).
function applyOnHeading(
  view: EditorView,
  transform: (ctx: HeadingContext) => TransactionSpec | null,
): boolean {
  const ctx = headingContext(view.state);
  if (!ctx) {
    return false;
  }
  const spec = transform(ctx);
  if (spec) {
    view.dispatch(spec);
  }
  return true;
}

const orgPromoteHeading: Command = (view) =>
  applyOnHeading(view, (ctx) => promoteHeading(ctx.here));

const orgDemoteHeading: Command = (view) =>
  applyOnHeading(view, (ctx) => demoteHeading(ctx.here));

const orgPromoteSubtree: Command = (view) =>
  applyOnHeading(view, (ctx) => promoteSubtree(ctx.sections, ctx.here));

const orgDemoteSubtree: Command = (view) =>
  applyOnHeading(view, (ctx) => demoteSubtree(ctx.sections, ctx.here));

const orgMoveSubtreeUp: Command = (view) =>
  applyOnHeading(view, (ctx) =>
    moveSubtreeUp(view.state, ctx.sections, ctx.here),
  );

const orgMoveSubtreeDown: Command = (view) =>
  applyOnHeading(view, (ctx) =>
    moveSubtreeDown(view.state, ctx.sections, ctx.here),
  );

const orgInsertHeading: Command = (view) => {
  view.dispatch(insertHeadingBelow(view.state, sectionsOf(view.state)));
  return true;
};

const orgInsertHeadingAfter: Command = (view) => {
  view.dispatch(insertHeadingAfterSubtree(view.state, sectionsOf(view.state)));
  return true;
};

// Highest precedence so vim never swallows the structure keys; each command
// returns false when not applicable, so Alt-arrows in body text still reach
// the default line-move and cursor bindings.
const orgKeymap = Prec.highest(
  keymap.of([
    { key: ORG_KEYS.moveSubtreeUp, run: orgMoveSubtreeUp },
    { key: ORG_KEYS.moveSubtreeDown, run: orgMoveSubtreeDown },
    { key: ORG_KEYS.promoteHeading, run: orgPromoteHeading },
    { key: ORG_KEYS.demoteHeading, run: orgDemoteHeading },
    { key: ORG_KEYS.promoteSubtree, run: orgPromoteSubtree },
    { key: ORG_KEYS.demoteSubtree, run: orgDemoteSubtree },
    { key: ORG_KEYS.insertHeading, run: orgInsertHeading },
    { key: ORG_KEYS.insertHeadingAfter, run: orgInsertHeadingAfter },
  ]),
);

/** The org structural-editing keymap: promote, demote, move and insert headings. */
function orgKeybindings(): Extension {
  return orgKeymap;
}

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
};

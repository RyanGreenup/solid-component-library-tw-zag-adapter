export const FOLD_CYCLE_KEYS = {
  cycleLocal: "Tab",
  cycleGlobal: "Shift-Tab",
} as const;

export const ORG_KEYS = {
  moveSubtreeUp: "Alt-ArrowUp",
  moveSubtreeDown: "Alt-ArrowDown",
  promoteHeading: "Alt-ArrowLeft",
  demoteHeading: "Alt-ArrowRight",
  promoteSubtree: "Alt-Shift-ArrowLeft",
  demoteSubtree: "Alt-Shift-ArrowRight",
  insertHeading: "Alt-Enter",
  insertHeadingAfter: "Mod-Enter",
} as const;

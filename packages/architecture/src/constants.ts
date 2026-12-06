/** Sizes, in graph units, that card measurement and drawing share. */
const CARD = {
  badge: 22,
  charWidth: 5.9,
  detailLine: 14,
  maxDetailLines: 3,
  minWidth: 190,
  padX: 12,
  padY: 12,
  icon: 16,
  iconGap: 8,
  techLine: 15,
  titleCharWidth: 7.4,
  titleLine: 18,
} as const;

const COMPOUND = {
  chipLine: 18,
  header: 56,
  inset: 16,
} as const;

const LANE = {
  descriptionChars: 24,
  descriptionLine: 14,
  descriptionLines: 3,
  inset: 16,
  /** Width of the label column of a top-down lane. */
  labelWidth: 176,
  /** Height of the label row of a left-right lane. */
  labelHeight: 72,
} as const;

const BOUNDARY = {
  header: 34,
  inset: 16,
} as const;

const EDGE_LABEL = {
  charWidth: 5.6,
  height: 16,
  padX: 8,
} as const;

const SPACING = {
  betweenLayers: "40",
  edgeEdge: "10",
  edgeLabel: "4",
  edgeNode: "14",
  nodeNode: "24",
  padding: "[top=12,left=12,bottom=12,right=12]",
} as const;

/** How much of a category's accent goes into fills and strokes, in percent. */
const MIX = {
  cardFill: 10,
  laneFill: 5,
  labelFill: 14,
  stroke: 55,
  text: 75,
} as const;

export { BOUNDARY, CARD, COMPOUND, EDGE_LABEL, LANE, MIX, SPACING };

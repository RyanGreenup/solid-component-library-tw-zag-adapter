/*
 * The `@ryangreenup/design-system` tokens the diagram is painted from. SVG
 * resolves `var()` itself, so a theme switch needs no script. The fallbacks
 * apply on a page that does not load the design system.
 */
const COLORS = {
  bandFill: "var(--accent, #eef3fa)",
  bandStroke: "var(--border, #9fb3c8)",
  edge: "var(--muted-foreground, #8a99a8)",
  groupFill: "var(--muted, #f4f7fb)",
  groupStroke: "var(--border, #b9c7d6)",
  nodeFill: "var(--card, #fff)",
  nodeStroke: "var(--muted-foreground, #6c7a89)",
  pillFill: "var(--primary, #2b4a6f)",
  pillText: "var(--primary-foreground, #fff)",
  strong: "var(--primary, #2b4a6f)",
  text: "var(--card-foreground, #111)",
  textMuted: "var(--muted-foreground, #6c7a89)",
} as const;

/** The number of `--chart-N` tokens the design system defines. */
const CHART_TOKENS = 5;
const HASH_SEED = 7;
const HASH_FACTOR = 31;

const ZOOM = { max: 8, min: 0.2, step: 1.15 } as const;

const NODE = {
  accentWidth: 4,
  lineHeight: 15,
  textX: 12,
  textXAccented: 14,
} as const;

const PILL = {
  charWidth: 5.6,
  gap: 4,
  height: 14,
  inset: 6,
  padding: 12,
  textY: 7.5,
} as const;

export { CHART_TOKENS, COLORS, HASH_FACTOR, HASH_SEED, NODE, PILL, ZOOM };

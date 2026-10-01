/** A point in graph coordinates. */
interface Pt {
  x: number;
  y: number;
}

/** An axis-aligned rectangle in graph coordinates. */
interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

export type { Box, Pt };

/** A count of items that share a kind. */
interface KindCount {
  readonly kind: string;
  readonly count: number;
}

/** Label used for items without a kind. */
const NO_KIND = "(none)";

/**
 * Counts items by kind, most common first, then by kind name.
 * @param items - Items with an optional kind, such as elements or relationships.
 * @returns One entry per kind.
 */
function countByKind(
  items: Iterable<{ readonly kind: string | null | undefined }>,
): KindCount[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const kind = item.kind ?? NO_KIND;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts]
    .map(([kind, count]) => ({ kind, count }))
    .toSorted((a, b) => b.count - a.count || a.kind.localeCompare(b.kind));
}

export { countByKind, NO_KIND };
export type { KindCount };

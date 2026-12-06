import type { ArchNode } from "./schema";

import { CARD, COMPOUND } from "./constants";

/** The text of a node card and the size it needs. */
interface Card {
  /** Wrapped lines under the title. */
  details: string[];
  height: number;
  /** The detail number shown in a badge, from the view's `detailIds`. */
  number: number | undefined;
  tech: string | undefined;
  title: string;
  width: number;
}

/**
 * Greedy word wrap.
 *
 * @param text - The text to wrap.
 * @param chars - The most characters on a line.
 * @param maxLines - Lines past this are dropped and the last gets an ellipsis.
 * @returns The lines.
 */
function wrap(text: string, chars: number, maxLines: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= chars) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  if (lines.length <= maxLines) {
    return lines;
  }
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1] ?? ""}…`;
  return kept;
}

const titleWidth = (title: string, numbered: boolean): number =>
  CARD.padX * 2 +
  CARD.icon +
  CARD.iconGap +
  title.length * CARD.titleCharWidth +
  (numbered ? CARD.badge + CARD.iconGap : 0);

const techText = (node: ArchNode): string | undefined =>
  node.technologies.length === 0 ? undefined : node.technologies.join(" · ");

/**
 * A leaf card: title, technologies, then the description.
 *
 * @param node - The node.
 * @param number - Its detail number, if it has one.
 * @returns The card.
 */
function leafCard(node: ArchNode, number: number | undefined): Card {
  const width = Math.max(
    CARD.minWidth,
    titleWidth(node.name, number !== undefined),
  );
  const chars = Math.floor((width - CARD.padX * 2) / CARD.charWidth);
  const details = wrap(node.description, chars, CARD.maxDetailLines);
  const tech = techText(node);
  return {
    details,
    height:
      CARD.padY * 2 +
      CARD.titleLine +
      (tech === undefined ? 0 : CARD.techLine) +
      details.length * CARD.detailLine,
    number,
    tech,
    title: node.name,
    width,
  };
}

/**
 * The header of a node drawn around its children: title, technologies and
 * one line of characteristics.
 *
 * @param node - The node.
 * @param number - Its detail number, if it has one.
 * @returns The card; its size is the minimum for the header.
 */
function compoundCard(node: ArchNode, number: number | undefined): Card {
  const traits = [...node.constraints, ...node.capabilities];
  const chips = (traits.length > 0 ? traits : node.responsibilities).join(
    "  ·  ",
  );
  const tech = techText(node);
  const title = tech === undefined ? node.name : `${node.name} (${tech})`;
  return {
    details: chips === "" ? [] : [chips],
    height: COMPOUND.header,
    number,
    tech: undefined,
    title,
    width: Math.max(
      titleWidth(title, number !== undefined),
      chips.length * CARD.charWidth + CARD.padX * 2,
    ),
  };
}

export { compoundCard, leafCard, wrap };
export type { Card };

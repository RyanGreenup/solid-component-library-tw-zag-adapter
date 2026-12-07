// oxlint-disable unicorn/no-null -- CodeMirror fold APIs use `null`, not `undefined`.
import type { EditorState } from "@codemirror/state";

/**
 * One ATX heading and the document ranges it owns.
 *
 * `bodyEnd` stops at the first following heading of any level, so it covers only the entry's own
 * text. `sectionEnd` stops at the first following heading of the same or a shallower level, so it
 * covers the whole subtree.
 */
interface Section {
  bodyEnd: number;
  headingFrom: number;
  headingTo: number;
  level: number;
  sectionEnd: number;
}

interface Head {
  from: number;
  level: number;
  lineNo: number;
  to: number;
}

/** Shallowest and deepest ATX heading levels Markdown allows. */
const MIN_HEADING_LEVEL = 1;
// oxlint-disable-next-line no-magic-numbers
const MAX_HEADING_LEVEL = 6;

const ATX_PATTERN = /^(?<hashes>#{1,6})(?:\s|$)/u;
const NOT_A_HEADING = 0;
const ONE_LINE = 1;

function atxLevel(text: string): number {
  return ATX_PATTERN.exec(text)?.groups?.["hashes"]?.length ?? NOT_A_HEADING;
}

function collectHeads(state: EditorState): Head[] {
  const { doc } = state;
  const heads: Head[] = [];
  for (let lineNum = 1; lineNum <= doc.lines; lineNum += ONE_LINE) {
    const line = doc.line(lineNum);
    const level = atxLevel(line.text);
    if (level > NOT_A_HEADING) {
      heads.push({ from: line.from, level, lineNo: lineNum, to: line.to });
    }
  }
  return heads;
}

/**
 * Index of the first head after `headIdx` at or above its level, i.e. the next peer. Returns
 * `heads.length` when the subtree runs to the end of the doc.
 */
function nextPeerIdx(heads: Head[], headIdx: number): number {
  const here = heads[headIdx];
  if (!here) {
    return heads.length;
  }
  for (let idx = headIdx + ONE_LINE; idx < heads.length; idx += ONE_LINE) {
    const head = heads[idx];
    if (head && head.level <= here.level) {
      return idx;
    }
  }
  return heads.length;
}

/** Every ATX heading in the document, with the body and subtree ranges it owns. */
function parseSections(state: EditorState): Section[] {
  const { doc } = state;
  const heads = collectHeads(state);
  // A range that runs up to `head` ends at the close of the line above it.
  const endAbove = (head: Head | undefined): number =>
    head ? doc.line(head.lineNo - ONE_LINE).to : doc.length;

  return heads.map((head, headIdx) => ({
    bodyEnd: endAbove(heads[headIdx + ONE_LINE]),
    headingFrom: head.from,
    headingTo: head.to,
    level: head.level,
    sectionEnd: endAbove(heads[nextPeerIdx(heads, headIdx)]),
  }));
}

/** The section whose heading line contains `pos`, or `null` when `pos` is elsewhere. */
function headingAt(sections: Section[], pos: number): Section | null {
  return (
    sections.find((sec) => sec.headingFrom <= pos && pos <= sec.headingTo) ??
    null
  );
}

/**
 * Headings directly under `parent`, skipping past each child's own subtree so grandchildren are
 * excluded. The level is not assumed to increase by exactly one, because Markdown permits a `##`
 * parent with a `####` child.
 */
function directChildren(sections: Section[], parent: Section): Section[] {
  const children: Section[] = [];
  let nextStart = parent.headingTo;
  for (const sec of sections) {
    const isDescendant =
      sec.headingFrom > parent.headingFrom &&
      sec.sectionEnd <= parent.sectionEnd;
    if (isDescendant && sec.headingFrom >= nextStart) {
      children.push(sec);
      nextStart = sec.sectionEnd;
    }
  }
  return children;
}

/** Shallowest level present; `MAX_HEADING_LEVEL` when there are no sections. */
function topLevel(sections: Section[]): number {
  let shallowest = MAX_HEADING_LEVEL;
  for (const sec of sections) {
    shallowest = Math.min(shallowest, sec.level);
  }
  return shallowest;
}

export {
  MAX_HEADING_LEVEL,
  MIN_HEADING_LEVEL,
  directChildren,
  headingAt,
  parseSections,
  topLevel,
};
export type { Section };

import type { JSX } from "@solidjs/web";
import type { ElkExtendedEdge, ElkNode } from "elkjs/lib/elk-api";

import { For, Show } from "solid-js";

import type { Pt } from "./core/geometry";

import {
  CHART_TOKENS,
  COLORS,
  HASH_FACTOR,
  HASH_SEED,
  NODE,
  PILL,
} from "./constants";

/** What the default renderers draw for a node, beyond its ELK labels. */
interface NodeMeta {
  /** Pill at the top-right, e.g. a count. */
  badge?: string;
  dashed?: boolean;
  /** Key for the accent colour; see `accentFor`. */
  group?: string;
  /** Text lines; the last one is the name. Defaults to the ELK labels. */
  lines?: string[];
  /** Secondary line shown under the name, e.g. a hostname. */
  sub?: string;
  /** Pill at the top-right, left of the badge; see `tagColorFor`. */
  tag?: string;
}

/**
 * Props of a node renderer. It draws from the node's top-left corner; the
 * diagram positions it.
 */
interface NodeRenderProps {
  /** The colour for `meta.group`, if the node has one. */
  accent: string | undefined;
  meta: NodeMeta | undefined;
  /** The laid-out node; `width` and `height` are set. */
  node: ElkNode;
  /** The colour for `meta.tag`, if `tagColorFor` gives one. */
  tagColor: string | undefined;
}

/** Props of a group renderer, which draws from the group's top-left corner. */
interface GroupRenderProps {
  meta: NodeMeta | undefined;
  node: ElkNode;
}

/** Props of an edge renderer, which draws in graph coordinates. */
interface EdgeRenderProps {
  edge: ElkExtendedEdge;
  /** The value for `marker-end` that draws the diagram's arrowhead. */
  markerEnd: string;
  /**
   * Where the edge's own coordinates (its sections and labels) start, in
   * graph coordinates.
   */
  origin: Pt;
  /** SVG path data along the laid-out edge. */
  path: string;
}

interface PillSpec {
  fill: string;
  text: string;
}

const pillWidth = (text: string): number =>
  text.length * PILL.charWidth + PILL.padding;

/**
 * The default accent: one of the design system's chart colours, picked by a
 * hash of the group so a group keeps its colour.
 *
 * @param group - The `NodeMeta.group` of a node.
 * @returns A CSS colour.
 */
function chartAccent(group: string): string {
  let hash = HASH_SEED;
  for (const char of group) {
    hash = (hash * HASH_FACTOR + (char.codePointAt(0) ?? 0)) % CHART_TOKENS;
  }
  return `var(--chart-${String(hash + 1)}, ${COLORS.strong})`;
}

function Pill(props: Readonly<PillSpec & { right: number }>): JSX.Element {
  return (
    <g transform={`translate(${String(props.right)},${String(PILL.inset)})`}>
      <rect
        x={-pillWidth(props.text)}
        width={pillWidth(props.text)}
        height={PILL.height}
        rx="7"
        fill={props.fill}
      />
      <text
        x={-pillWidth(props.text) / 2}
        y={PILL.textY}
        text-anchor="middle"
        dominant-baseline="middle"
        font-size="9"
        font-weight="600"
        fill={COLORS.pillText}
      >
        {props.text}
      </text>
    </g>
  );
}

const lineY = (index: number): number =>
  NODE.lineHeight + index * NODE.lineHeight;

// The tag and badge pills, laid out leftwards from the top-right corner
function NodePills(props: Readonly<NodeRenderProps>): JSX.Element {
  const pills = (): PillSpec[] => {
    const { badge, tag } = props.meta ?? {};
    return [
      ...(tag === undefined
        ? []
        : [{ fill: props.tagColor ?? COLORS.pillFill, text: tag }]),
      ...(badge === undefined ? [] : [{ fill: COLORS.pillFill, text: badge }]),
    ];
  };
  const right = (index: number): number =>
    (props.node.width ?? 0) -
    PILL.inset -
    pills()
      .slice(0, index)
      .reduce((used, pill) => used + pillWidth(pill.text) + PILL.gap, 0);
  return (
    <For each={pills()}>
      {(pill, index) => (
        <Pill right={right(index())} text={pill.text} fill={pill.fill} />
      )}
    </For>
  );
}

/** The default node: a card with text lines, an accent bar and pills. */
function NodeBox(props: Readonly<NodeRenderProps>): JSX.Element {
  const width = (): number => props.node.width ?? 0;
  const lines = (): string[] =>
    props.meta?.lines ??
    props.node.labels?.flatMap((label) => label.text ?? []) ?? [props.node.id];
  const inset = (): number =>
    props.accent === undefined ? 0 : NODE.accentWidth;
  const textX = (): number =>
    props.accent === undefined ? NODE.textX : NODE.textXAccented;
  const isName = (index: number): boolean => index === lines().length - 1;

  return (
    <>
      <Show when={props.accent}>
        {(accent) => (
          <rect
            width={width()}
            height={props.node.height}
            rx="6"
            fill={accent()}
          />
        )}
      </Show>
      <rect
        x={inset()}
        width={width() - inset()}
        height={props.node.height}
        rx="6"
        fill={COLORS.nodeFill}
        stroke={props.accent ?? COLORS.nodeStroke}
        stroke-opacity={props.accent === undefined ? "1" : "0.55"}
        stroke-dasharray={props.meta?.dashed === true ? "4 3" : undefined}
      />
      <For each={lines()}>
        {(line, index) => (
          <text
            x={textX()}
            y={lineY(index())}
            dominant-baseline="middle"
            font-size={isName(index()) ? "12" : "10"}
            font-weight={isName(index()) ? "600" : "400"}
            fill={isName(index()) ? COLORS.text : COLORS.textMuted}
          >
            {line}
          </text>
        )}
      </For>
      <Show when={props.meta?.sub}>
        {(sub) => (
          <text
            x={textX()}
            y={lineY(lines().length)}
            dominant-baseline="middle"
            font-size="10"
            font-family="ui-monospace, monospace"
            fill={COLORS.strong}
          >
            {sub()}
          </text>
        )}
      </Show>
      <NodePills {...props} />
    </>
  );
}

/** The default group: a labelled box behind its children. */
function GroupBox(props: Readonly<GroupRenderProps>): JSX.Element {
  return (
    <>
      <rect
        width={props.node.width}
        height={props.node.height}
        rx="10"
        fill={COLORS.groupFill}
        fill-opacity="0.9"
        stroke={COLORS.groupStroke}
      />
      <text
        x="14"
        y="24"
        font-size="12"
        font-weight="700"
        letter-spacing="0.04em"
        fill={COLORS.strong}
      >
        {props.meta?.lines?.[0] ??
          props.node.labels?.[0]?.text ??
          props.node.id}
      </text>
    </>
  );
}

/** The default edge: a thin line with an arrowhead. */
function EdgePath(props: Readonly<EdgeRenderProps>): JSX.Element {
  return (
    <path
      d={props.path}
      fill="none"
      stroke={COLORS.edge}
      stroke-width="1.2"
      marker-end={props.markerEnd}
    />
  );
}

export { chartAccent, EdgePath, GroupBox, NodeBox };
export type { EdgeRenderProps, GroupRenderProps, NodeMeta, NodeRenderProps };

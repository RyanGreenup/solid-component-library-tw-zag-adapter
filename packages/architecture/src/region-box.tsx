import type { JSX } from "@solidjs/web";

import { For, Show } from "solid-js";

import type { Paint } from "./node-cards";
import type { Region } from "./view-model";

import { BOUNDARY, CARD, LANE } from "./constants";
import { CATEGORY_ICONS } from "./icons";
import { Glyph, NEUTRAL } from "./node-cards";
import { categoryPaint } from "./semantics";

/** Props of a region: what it is, its laid-out size and the view direction. */
interface RegionProps {
  height: number;
  region: Region;
  topDown: boolean;
  width: number;
}

interface Rect {
  height: number;
  width: number;
  x: number;
  y: number;
}

const half = LANE.inset / 2;

// A lane's label column (row, left to right) and the area its nodes sit in
function laneRects(size: Readonly<Omit<RegionProps, "region">>): {
  content: Rect;
  label: Rect;
} {
  if (size.topDown) {
    return {
      content: {
        height: size.height - LANE.inset,
        width: size.width - LANE.labelWidth,
        x: LANE.labelWidth - half,
        y: half,
      },
      label: {
        height: size.height - LANE.inset,
        width: LANE.labelWidth - LANE.inset,
        x: half,
        y: half,
      },
    };
  }
  return {
    content: {
      height: size.height - LANE.labelHeight,
      width: size.width - LANE.inset,
      x: half,
      y: LANE.labelHeight - half,
    },
    label: {
      height: LANE.labelHeight - LANE.inset,
      width: size.width - LANE.inset,
      x: half,
      y: half,
    },
  };
}

function Lane(props: Readonly<RegionProps & { paint: Paint }>): JSX.Element {
  const rects = (): ReturnType<typeof laneRects> =>
    laneRects({
      height: props.height,
      topDown: props.topDown,
      width: props.width,
    });
  return (
    <>
      <rect {...rects().label} rx="8" fill={props.paint.labelFill} />
      <rect
        {...rects().content}
        rx="8"
        fill={props.paint.laneFill}
        stroke={props.paint.stroke}
        stroke-opacity="0.5"
      />
      <Glyph
        icon={CATEGORY_ICONS[props.region.category ?? "core"]}
        color={props.paint.text}
        x={LANE.inset}
        y={LANE.inset}
      />
      <text
        x={LANE.inset + CARD.icon + CARD.iconGap}
        y={LANE.inset + CARD.icon / 2}
        dominant-baseline="central"
        font-size="13"
        font-weight="700"
        fill={props.paint.text}
      >
        {props.region.name}
      </text>
      <For each={props.region.descriptionLines}>
        {(line, index) => (
          <text
            x={LANE.inset}
            y={LANE.inset + CARD.icon + LANE.descriptionLine * (index() + 1)}
            dominant-baseline="central"
            font-size="11"
            fill="var(--muted-foreground, #555)"
          >
            {line}
          </text>
        )}
      </For>
    </>
  );
}

/**
 * A lane (a labelled row) or a boundary (a dashed, titled box), coloured by
 * the category most of its nodes belong to.
 *
 * @param props - The region and its laid-out size.
 * @returns The region, drawn behind its nodes.
 */
function RegionBox(props: Readonly<RegionProps>): JSX.Element {
  const paint = (): Paint =>
    props.region.category === undefined
      ? NEUTRAL
      : categoryPaint(props.region.category);
  return (
    <g data-region={props.region.kind}>
      <Show
        when={props.region.kind === "lane"}
        fallback={
          <>
            <rect
              width={props.width}
              height={props.height}
              rx="10"
              fill={paint().laneFill}
              stroke={paint().stroke}
              stroke-dasharray="6 4"
            />
            <text
              x={BOUNDARY.inset}
              y={BOUNDARY.header / 2}
              dominant-baseline="central"
              font-size="13"
              font-weight="700"
              fill={paint().text}
            >
              {props.region.name}
            </text>
          </>
        }
      >
        <Lane {...props} paint={paint()} />
      </Show>
    </g>
  );
}

export { RegionBox };

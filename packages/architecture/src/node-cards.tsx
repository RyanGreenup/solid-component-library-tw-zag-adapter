import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";

import type { Card } from "./cards";
import type { Icon } from "./icons";
import type { ArchNode } from "./schema";
import type { ViewModel } from "./view-model";

import { CARD, COMPOUND } from "./constants";
import { KIND_ICONS } from "./icons";
import { categoryPaint } from "./semantics";
import { categoryOf } from "./view-model";

type Paint = ReturnType<typeof categoryPaint>;

const NEUTRAL: Paint = {
  fill: "var(--card, #fff)",
  labelFill: "var(--muted, #f4f4f5)",
  laneFill: "var(--muted, #f4f4f5)",
  stroke: "var(--border, #d4d4d8)",
  text: "var(--card-foreground, #111)",
};

/** Props of a card: the model to read and the element it draws. */
interface CardProps {
  height: number;
  id: string;
  model: Accessor<ViewModel>;
  width: number;
}

/**
 * An icon placed at a point of an SVG.
 *
 * @param props - The icon, its colour and its top-left corner.
 * @returns The icon.
 */
function Glyph(
  props: Readonly<{ color: string; icon: Icon; x: number; y: number }>,
): JSX.Element {
  const IconComponent = dynamic(() => props.icon);
  return (
    <g transform={`translate(${String(props.x)},${String(props.y)})`}>
      <IconComponent size={CARD.icon} color={props.color} stroke-width={2} />
    </g>
  );
}

function NumberBadge(
  props: Readonly<{ color: string; number: number; y: number }>,
): JSX.Element {
  const radius = CARD.badge / 2;
  return (
    <g
      transform={`translate(${String(CARD.padX + radius)},${String(props.y)})`}
    >
      <circle r={radius} fill={props.color} />
      <text
        text-anchor="middle"
        dominant-baseline="central"
        font-size="11"
        font-weight="700"
        fill="var(--card, #fff)"
      >
        {props.number}
      </text>
    </g>
  );
}

// The optional number badge, the icon and the title, centred on `y`
function TitleRow(
  props: Readonly<{ card: Card; color: string; icon: Icon; y: number }>,
): JSX.Element {
  const iconX = (): number =>
    CARD.padX +
    (props.card.number === undefined ? 0 : CARD.badge + CARD.iconGap);
  return (
    <>
      <Show when={props.card.number}>
        {(number) => (
          <NumberBadge number={number()} color={props.color} y={props.y} />
        )}
      </Show>
      <Glyph
        icon={props.icon}
        color={props.color}
        x={iconX()}
        y={props.y - CARD.icon / 2}
      />
      <text
        x={iconX() + CARD.icon + CARD.iconGap}
        y={props.y}
        dominant-baseline="central"
        font-size="13"
        font-weight="700"
        fill={props.color}
      >
        {props.card.title}
      </text>
    </>
  );
}

const nodePaint = (node: ArchNode | undefined): Paint =>
  node === undefined ? NEUTRAL : categoryPaint(categoryOf(node));

/**
 * A leaf node: title, technologies and description, coloured by its kind.
 *
 * @param props - The model and the node's laid-out size.
 * @returns The card.
 */
function NodeCard(props: Readonly<CardProps>): JSX.Element {
  const node = (): ArchNode | undefined => props.model().nodes.get(props.id);
  const card = (): Card | undefined => props.model().cards.get(props.id);
  const paint = (): Paint => nodePaint(node());
  const detailTop = (): number =>
    CARD.padY +
    CARD.titleLine +
    (card()?.tech === undefined ? 0 : CARD.techLine);
  return (
    <Show when={card()}>
      {(shown) => (
        <g data-kind={node()?.kind}>
          <rect
            width={props.width}
            height={props.height}
            rx="8"
            fill={paint().fill}
            stroke={paint().stroke}
          />
          <TitleRow
            card={shown()}
            color={paint().text}
            icon={KIND_ICONS[node()?.kind ?? "component"]}
            y={CARD.padY + CARD.titleLine / 2}
          />
          <Show when={shown().tech}>
            {(tech) => (
              <text
                x={CARD.padX}
                y={CARD.padY + CARD.titleLine + CARD.techLine / 2}
                dominant-baseline="central"
                font-size="10.5"
                font-family="ui-monospace, monospace"
                fill="var(--muted-foreground, #555)"
              >
                {tech()}
              </text>
            )}
          </Show>
          <For each={shown().details}>
            {(line, index) => (
              <text
                x={CARD.padX}
                y={
                  detailTop() + index() * CARD.detailLine + CARD.detailLine / 2
                }
                dominant-baseline="central"
                font-size="11"
                fill="var(--card-foreground, #222)"
              >
                {line}
              </text>
            )}
          </For>
        </g>
      )}
    </Show>
  );
}

/**
 * A node drawn around its children: a header, then the children below it.
 *
 * @param props - The model and the node's laid-out size.
 * @returns The container.
 */
function CompoundCard(props: Readonly<CardProps>): JSX.Element {
  const node = (): ArchNode | undefined => props.model().nodes.get(props.id);
  const paint = (): Paint => nodePaint(node());
  return (
    <Show when={props.model().cards.get(props.id)}>
      {(card) => (
        <g data-kind={node()?.kind}>
          <rect
            width={props.width}
            height={props.height}
            rx="10"
            fill={paint().fill}
            stroke={paint().stroke}
          />
          <TitleRow
            card={card()}
            color={paint().text}
            icon={KIND_ICONS[node()?.kind ?? "service"]}
            y={COMPOUND.inset + CARD.padY / 2}
          />
          <For each={card().details}>
            {(line) => (
              <text
                x={props.width / 2}
                y={COMPOUND.inset + CARD.titleLine + COMPOUND.chipLine / 2}
                text-anchor="middle"
                dominant-baseline="central"
                font-size="11"
                fill="var(--card-foreground, #222)"
              >
                {line}
              </text>
            )}
          </For>
        </g>
      )}
    </Show>
  );
}

export { CompoundCard, Glyph, NEUTRAL, NodeCard };
export type { CardProps, Paint };

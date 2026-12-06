import type { JSX } from "@solidjs/web";

import CircleCheckIcon from "@lucide/solid/icons/circle-check";
import { For, Show } from "solid-js";

import type { ArchDeployment, Architecture, ArchNode } from "./schema";
import type { Category } from "./semantics";

import { CATEGORIES, CATEGORY_ORDER, categoryPaint } from "./semantics";
import { categoryOf } from "./view-model";

const PANEL =
  "rounded-xl border border-border bg-card p-4 text-card-foreground";
const HEADING = "mb-3 text-base font-bold";

/**
 * A titled card that holds one section of the document.
 *
 * @param props - The title, an optional class and the content.
 * @returns The section.
 */
function Panel(
  props: Readonly<{ children: JSX.Element; title: string; class?: string }>,
): JSX.Element {
  return (
    <section class={`${PANEL} ${props.class ?? ""}`} aria-label={props.title}>
      <h2 class={HEADING}>{props.title}</h2>
      {props.children}
    </section>
  );
}

/**
 * A list with a check mark before each item.
 *
 * @param props - The items.
 * @returns The list.
 */
function CheckList(props: Readonly<{ items: readonly string[] }>): JSX.Element {
  return (
    <ul class="flex flex-col gap-1.5 text-sm">
      <For each={props.items}>
        {(item) => (
          <li class="flex items-start gap-2">
            <CircleCheckIcon
              size={16}
              class="mt-0.5 shrink-0"
              color="var(--arch-data, #22c55e)"
            />
            <span>{item}</span>
          </li>
        )}
      </For>
    </ul>
  );
}

/** The context box of the header: domain, scale, audience and platform. */
function ContextBox(
  props: Readonly<{
    doc: Architecture;
    deployment: ArchDeployment | undefined;
  }>,
): JSX.Element {
  const rows = (): [string, string][] => {
    const { context } = props.doc.system;
    return [
      ["Domain", context.domain],
      ["Scale", context.scale],
      ["Audience", context.audience],
      ["Deployment", props.deployment?.platform],
    ].filter((row): row is [string, string] => row[1] !== undefined);
  };
  return (
    <dl
      class={`${PANEL} grid shrink-0 grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm`}
    >
      <dt class="col-span-2 mb-1 font-bold">Context</dt>
      <For each={rows()}>
        {([term, value]) => (
          <>
            <dt class="text-muted-foreground">{term}</dt>
            <dd>{value}</dd>
          </>
        )}
      </For>
    </dl>
  );
}

/**
 * The system's goals on one wrapping row.
 *
 * @param props - The goals.
 * @returns The goals section.
 */
function GoalsBar(props: Readonly<{ goals: readonly string[] }>): JSX.Element {
  return (
    <section
      class={`${PANEL} flex flex-wrap items-center gap-x-6 gap-y-2`}
      aria-label="Goals"
    >
      <h2 class="font-bold">Goals</h2>
      <For each={props.goals}>
        {(goal) => (
          <span class="flex items-center gap-1.5 text-sm">
            <CircleCheckIcon size={16} color="var(--arch-data, #22c55e)" />
            {goal}
          </span>
        )}
      </For>
    </section>
  );
}

/** The numbered descriptions of the view's `detailIds`. */
function DescriptionPanel(
  props: Readonly<{ nodes: readonly ArchNode[] }>,
): JSX.Element {
  return (
    <Panel title="System description">
      <ol class="flex flex-col gap-3">
        <For each={props.nodes}>
          {(node, index) => {
            const paint = (): ReturnType<typeof categoryPaint> =>
              categoryPaint(categoryOf(node));
            return (
              <li
                class="flex gap-3 rounded-lg border p-3 text-sm"
                style={{
                  background: paint().fill,
                  "border-color": paint().stroke,
                }}
              >
                <span
                  class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ background: paint().text }}
                >
                  {index() + 1}
                </span>
                <div>
                  <h3 class="font-bold" style={{ color: paint().text }}>
                    {node.name}
                  </h3>
                  <p>{node.description}</p>
                  <Show when={node.responsibilities.length > 0}>
                    <p class="mt-1 text-muted-foreground">
                      {node.responsibilities.join(" · ")}
                    </p>
                  </Show>
                </div>
              </li>
            );
          }}
        </For>
      </ol>
    </Panel>
  );
}

function Swatch(props: Readonly<{ category: Category }>): JSX.Element {
  const paint = (): ReturnType<typeof categoryPaint> =>
    categoryPaint(props.category);
  return (
    <li class="flex items-center gap-2">
      <span
        class="h-3 w-6 rounded border"
        style={{ background: paint().fill, "border-color": paint().stroke }}
      />
      {CATEGORIES[props.category].label}
    </li>
  );
}

/** The arrow styles, and the categories that appear in the view. */
function LegendPanel(
  props: Readonly<{ categories: ReadonlySet<Category> }>,
): JSX.Element {
  return (
    <Panel title="Legend">
      <div class="grid grid-cols-2 gap-4 text-xs">
        <ul class="flex flex-col gap-2">
          <li class="flex items-center gap-2">
            <svg width="32" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="32" y2="4" stroke="currentColor" />
            </svg>
            Synchronous request
          </li>
          <li class="flex items-center gap-2">
            <svg width="32" height="8" aria-hidden="true">
              <line
                x1="0"
                y1="4"
                x2="32"
                y2="4"
                stroke="currentColor"
                stroke-dasharray="5 4"
              />
            </svg>
            Asynchronous flow
          </li>
          <li class="flex items-center gap-2">
            <span class="h-3 w-6 rounded border border-dashed border-muted-foreground" />
            Boundary
          </li>
        </ul>
        <ul class="flex flex-col gap-2">
          <For
            each={CATEGORY_ORDER.filter((category) =>
              props.categories.has(category),
            )}
          >
            {(category) => <Swatch category={category} />}
          </For>
        </ul>
      </div>
    </Panel>
  );
}

// How a deployment unit scales: its scaling note, or its replica count
function scalingText(
  unit: ArchDeployment["units"][number],
): string | undefined {
  if (unit.scaling !== undefined || unit.replicas === undefined) {
    return unit.scaling;
  }
  return `${String(unit.replicas)} ${unit.replicas === 1 ? "replica" : "replicas"}`;
}

/**
 * The deployment a view refers to: platform, environment, units and
 * observability.
 *
 * @param props - The deployment, and node names by id.
 * @returns The deployment section.
 */
function DeploymentPanel(
  props: Readonly<{
    deployment: ArchDeployment;
    names: ReadonlyMap<string, string>;
  }>,
): JSX.Element {
  return (
    <Panel title={`Deployment — ${props.deployment.name}`}>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt class="text-muted-foreground">Platform</dt>
        <dd>{props.deployment.platform}</dd>
        <Show when={props.deployment.environment}>
          {(environment) => (
            <>
              <dt class="text-muted-foreground">Environment</dt>
              <dd>{environment()}</dd>
            </>
          )}
        </Show>
        <For each={props.deployment.units}>
          {(unit) => (
            <>
              <dt class="text-muted-foreground">{unit.runtime}</dt>
              <dd>
                {unit.nodeIds.map((id) => props.names.get(id) ?? id).join(", ")}
                <Show when={scalingText(unit)}>
                  {(scaling) => (
                    <span class="text-muted-foreground"> · {scaling()}</span>
                  )}
                </Show>
              </dd>
            </>
          )}
        </For>
        <Show when={props.deployment.observability.length > 0}>
          <dt class="text-muted-foreground">Observability</dt>
          <dd>{props.deployment.observability.join(" · ")}</dd>
        </Show>
      </dl>
    </Panel>
  );
}

export {
  CheckList,
  ContextBox,
  DeploymentPanel,
  DescriptionPanel,
  GoalsBar,
  LegendPanel,
  Panel,
};

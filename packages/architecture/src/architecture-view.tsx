import type { ElkLayouter } from "@ryangreenup/diagram";
import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { Diagram } from "@ryangreenup/diagram";
import { createMemo, Show } from "solid-js";

import type {
  ArchDeployment,
  Architecture,
  ArchNode,
  SectionName,
} from "./schema";
import type { Category } from "./semantics";
import type { ViewModel } from "./view-model";

import {
  CheckList,
  ContextBox,
  DeploymentPanel,
  DescriptionPanel,
  GoalsBar,
  LegendPanel,
  Panel,
} from "./panels";
import { createViewRenderers } from "./renderers";
import { laneLayouter } from "./stretch-lanes";
import { buildViewModel, categoryOf } from "./view-model";

/** Props of `ArchitectureView`. */
interface ArchitectureViewProps {
  /** A document parsed by `parseArchitecture`, so defaults are applied. */
  architecture: Architecture;
  class?: string;
  /** The ELK instance to lay out with, e.g. the Web Worker build. */
  elk?: ElkLayouter;
  /** The view to draw; the first view by default. */
  viewId?: string;
}

/** What the parts of the page read, derived from the document and view. */
interface Page {
  deployment: Accessor<ArchDeployment | undefined>;
  details: Accessor<ArchNode[]>;
  extensions: Accessor<string[]>;
  has: (section: SectionName) => boolean;
  model: Accessor<ViewModel>;
  system: Accessor<Architecture["system"]>;
}

function createPage(props: Readonly<ArchitectureViewProps>): Page {
  const model = createMemo(() =>
    buildViewModel(props.architecture, props.viewId),
  );
  return {
    deployment: () =>
      props.architecture.deployments.find(
        (candidate) => candidate.id === model().view.deploymentId,
      ),
    details: () =>
      model().view.detailIds.flatMap((id) => model().nodes.get(id) ?? []),
    extensions: () =>
      props.architecture.nodes.flatMap((node) =>
        node.extensionPoints.map((point) => `${node.name}: ${point}`),
      ),
    has: (section) => model().view.sections.includes(section),
    model,
    system: () => props.architecture.system,
  };
}

function Header(
  props: Readonly<{ architecture: Architecture; page: Page }>,
): JSX.Element {
  return (
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div class="max-w-3xl">
        <h1 class="text-2xl font-bold">
          {props.page.system().name}
          <Show when={props.page.system().version}>
            {(version) => (
              <span class="text-muted-foreground"> v{version()}</span>
            )}
          </Show>
          {" — "}
          {props.page.model().view.name}
        </h1>
        <p class="mt-1 text-muted-foreground">
          {props.page.system().description}
        </p>
      </div>
      <Show when={props.page.has("context")}>
        <ContextBox
          doc={props.architecture}
          deployment={props.page.deployment()}
        />
      </Show>
    </header>
  );
}

function Aside(props: Readonly<{ page: Page }>): JSX.Element {
  const showDetails = (): boolean =>
    props.page.has("description") && props.page.details().length > 0;
  const guarantees = (): string[] =>
    props.page.has("guarantees")
      ? props.page.system().guarantees.map((guarantee) => guarantee.statement)
      : [];
  return (
    <Show when={showDetails() || guarantees().length > 0}>
      <aside class="flex min-w-72 flex-[1_1_18rem] flex-col gap-4">
        <Show when={showDetails()}>
          <DescriptionPanel nodes={props.page.details()} />
        </Show>
        <Show when={guarantees().length > 0}>
          <Panel title="Key characteristics">
            <CheckList items={guarantees()} />
          </Panel>
        </Show>
      </aside>
    </Show>
  );
}

function Footer(
  props: Readonly<{ architecture: Architecture; page: Page }>,
): JSX.Element {
  const deployment = (): ArchDeployment | undefined =>
    props.page.has("deployment") ? props.page.deployment() : undefined;
  const extensions = (): string[] =>
    props.page.has("extensions") ? props.page.extensions() : [];
  const categories = (): Set<Category> =>
    new Set(
      [...props.page.model().shown].flatMap((id) => {
        const node = props.page.model().nodes.get(id);
        return node === undefined ? [] : [categoryOf(node)];
      }),
    );
  const names = (): Map<string, string> =>
    new Map(props.architecture.nodes.map((node) => [node.id, node.name]));
  return (
    <Show
      when={
        props.page.has("legend") ||
        deployment() !== undefined ||
        extensions().length > 0
      }
    >
      <div class="grid grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-4">
        <Show when={props.page.has("legend")}>
          <LegendPanel categories={categories()} />
        </Show>
        <Show when={deployment()}>
          {(shown) => <DeploymentPanel deployment={shown()} names={names()} />}
        </Show>
        <Show when={extensions().length > 0}>
          <Panel title="Extensibility">
            <CheckList items={extensions()} />
          </Panel>
        </Show>
      </div>
    </Show>
  );
}

/**
 * One view of an architecture as a document: a header with the system's
 * context and goals, the diagram, and the sections the view lists. Colours
 * and icons follow from each node's kind.
 */
function ArchitectureView(props: Readonly<ArchitectureViewProps>): JSX.Element {
  const page = createPage(props);
  const renderers = createViewRenderers(page.model);
  const elk = createMemo(() => laneLayouter(props.elk));
  return (
    <article
      class={`flex flex-col gap-4 bg-background p-4 text-foreground ${props.class ?? ""}`}
    >
      <Header architecture={props.architecture} page={page} />
      <Show when={page.has("goals") && page.system().goals.length > 0}>
        <GoalsBar goals={page.system().goals} />
      </Show>
      <div class="flex flex-wrap items-start gap-4">
        <section
          class="min-w-0 flex-[3_1_40rem] rounded-xl border border-border bg-card p-2"
          aria-label="Diagram"
        >
          <Diagram
            graph={page.model().graph}
            elk={elk()}
            maxHeight="none"
            renderNode={renderers.renderNode}
            renderGroup={renderers.renderGroup}
            renderEdge={renderers.renderEdge}
            fallback={<p class="p-4 text-muted-foreground">Laying out…</p>}
          />
        </section>
        <Aside page={page} />
      </div>
      <Footer architecture={props.architecture} page={page} />
    </article>
  );
}

export { ArchitectureView };
export type { ArchitectureViewProps };

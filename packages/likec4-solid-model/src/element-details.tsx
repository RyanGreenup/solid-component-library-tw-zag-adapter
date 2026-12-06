import type { Component } from "solid-js";

import { Badge } from "@ryangreenup/zag-framework-adapter-badge";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { createMemo, For, Show } from "solid-js";

import type { ModelElement, ModelRelationship } from "./types";

interface ElementLinkProps {
  element: ModelElement;
  onSelect: ((fqn: string) => void) | undefined;
}

interface RelationshipListProps {
  heading: string;
  /** The end of each relationship that is the current element or inside it. */
  nearEnd: "source" | "target";
  relationships: readonly ModelRelationship[];
  element: ModelElement;
  limit: number;
  onSelectElement: ((fqn: string) => void) | undefined;
}

interface ChildListProps {
  element: ModelElement;
  onSelectElement: ((fqn: string) => void) | undefined;
}

interface ViewListProps {
  element: ModelElement;
  onSelectView: ((viewId: string) => void) | undefined;
}

interface ElementCardProps {
  element: ModelElement;
  limit: number;
  onSelectElement: ((fqn: string) => void) | undefined;
  onSelectView: ((viewId: string) => void) | undefined;
}

/** Props for {@link ElementDetails}. */
interface ElementDetailsProps {
  /** The element to describe, or undefined when nothing is selected. */
  element: ModelElement | undefined;
  /** Called with the name of an element linked from the details. */
  onSelectElement?: (fqn: string) => void;
  /** Called with the id of a view linked from the details. */
  onSelectView?: (viewId: string) => void;
  /** Most relationships to list per direction (default 30). */
  limit?: number;
}

const DEFAULT_LIMIT = 30;

// A link button set in running text: no box of its own, and it may wrap.
const LINK_CLASS =
  "h-auto justify-start p-0 text-start text-sm whitespace-normal wrap-anywhere";
const SECTION_CLASS = "grid gap-1.5";
const HEADING_CLASS = "text-sm font-semibold";
const COUNT_CLASS = "font-normal text-muted-foreground";
const EMPTY_CLASS = "text-sm text-muted-foreground";
const CHIPS_CLASS = "flex flex-wrap gap-x-3 gap-y-1";

const ElementLink: Component<ElementLinkProps> = (props) => (
  <Button
    variant="link"
    class={LINK_CLASS}
    title={props.element.id}
    onClick={() => {
      props.onSelect?.(props.element.id);
    }}
  >
    {props.element.title}
  </Button>
);

const RelationshipList: Component<RelationshipListProps> = (props) => {
  const shown = createMemo(() => props.relationships.slice(0, props.limit));
  const farEnd = (relationship: ModelRelationship): ModelElement =>
    props.nearEnd === "source" ? relationship.target : relationship.source;
  const nearEnd = (relationship: ModelRelationship): ModelElement =>
    props.nearEnd === "source" ? relationship.source : relationship.target;

  return (
    <section class={SECTION_CLASS}>
      <h4 class={HEADING_CLASS}>
        {props.heading}{" "}
        <span class={COUNT_CLASS}>{props.relationships.length}</span>
      </h4>
      <Show
        when={props.relationships.length > 0}
        fallback={<p class={EMPTY_CLASS}>None.</p>}
      >
        <ul class="grid gap-1 text-sm">
          <For each={shown()}>
            {(relationship) => (
              <li>
                <Badge class="font-mono" variant="secondary">
                  {relationship.kind ?? relationship.title ?? "relates"}
                </Badge>{" "}
                <ElementLink
                  element={farEnd(relationship)}
                  onSelect={props.onSelectElement}
                />
                <Show when={nearEnd(relationship) !== props.element}>
                  <span class="text-muted-foreground">
                    {" "}
                    via{" "}
                    <ElementLink
                      element={nearEnd(relationship)}
                      onSelect={props.onSelectElement}
                    />
                  </span>
                </Show>
              </li>
            )}
          </For>
        </ul>
        <Show when={props.relationships.length > shown().length}>
          <p class={EMPTY_CLASS}>
            and {props.relationships.length - shown().length} more
          </p>
        </Show>
      </Show>
    </section>
  );
};

const ChildList: Component<ChildListProps> = (props) => {
  const children = createMemo(() => [...props.element.children()]);
  return (
    <Show when={children().length > 0}>
      <section class={SECTION_CLASS}>
        <h4 class={HEADING_CLASS}>
          Contains <span class={COUNT_CLASS}>{children().length}</span>
        </h4>
        <ul class={CHIPS_CLASS}>
          <For each={children()}>
            {(child) => (
              <li>
                <ElementLink element={child} onSelect={props.onSelectElement} />
              </li>
            )}
          </For>
        </ul>
      </section>
    </Show>
  );
};

const ViewList: Component<ViewListProps> = (props) => {
  const views = createMemo(() => [...props.element.views()]);
  return (
    <Show when={views().length > 0}>
      <section class={SECTION_CLASS}>
        <h4 class={HEADING_CLASS}>Shown in views</h4>
        <ul class={CHIPS_CLASS}>
          <For each={views()}>
            {(view) => (
              <li>
                <Button
                  variant="link"
                  class={LINK_CLASS}
                  onClick={() => {
                    props.onSelectView?.(view.id);
                  }}
                >
                  {view.titleOrId}
                </Button>
              </li>
            )}
          </For>
        </ul>
      </section>
    </Show>
  );
};

const ElementCard: Component<ElementCardProps> = (props) => {
  const outgoing = createMemo(() => [...props.element.outgoing()]);
  const incoming = createMemo(() => [...props.element.incoming()]);

  return (
    <article
      class="grid content-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground"
      data-slot="likec4-element-details"
    >
      <header class="grid gap-1.5">
        <h3 class="text-base font-semibold">{props.element.title}</h3>
        <p class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge class="font-mono" variant="secondary">
            {props.element.kind}
          </Badge>
          <Show when={props.element.technology}>
            {(technology) => <span>{technology()}</span>}
          </Show>
        </p>
        <code class="font-mono text-xs wrap-anywhere text-muted-foreground">
          {props.element.id}
        </code>
      </header>
      <Show when={props.element.description.text}>
        {(text) => (
          <p class="text-sm wrap-anywhere whitespace-pre-wrap">{text()}</p>
        )}
      </Show>
      <Show when={props.element.parent}>
        {(parent) => (
          <p class="text-sm">
            Inside{" "}
            <ElementLink element={parent()} onSelect={props.onSelectElement} />
          </p>
        )}
      </Show>
      <ChildList
        element={props.element}
        onSelectElement={props.onSelectElement}
      />
      <RelationshipList
        heading="Outgoing"
        nearEnd="source"
        relationships={outgoing()}
        element={props.element}
        limit={props.limit}
        onSelectElement={props.onSelectElement}
      />
      <RelationshipList
        heading="Incoming"
        nearEnd="target"
        relationships={incoming()}
        element={props.element}
        limit={props.limit}
        onSelectElement={props.onSelectElement}
      />
      <ViewList element={props.element} onSelectView={props.onSelectView} />
    </article>
  );
};

/**
 * Describes one model element: its kind, technology and description, its
 * parent and children, its relationships and the views that show it.
 * Linked elements and views call the selection handlers.
 * @param props - The element and the selection handlers.
 * @returns The element details, or a prompt when nothing is selected.
 */
const ElementDetails: Component<ElementDetailsProps> = (props) => (
  <Show
    when={props.element}
    fallback={
      <p class={EMPTY_CLASS}>
        Select an element in the diagram or the search results.
      </p>
    }
  >
    {(element) => (
      <ElementCard
        element={element()}
        limit={props.limit ?? DEFAULT_LIMIT}
        onSelectElement={props.onSelectElement}
        onSelectView={props.onSelectView}
      />
    )}
  </Show>
);

export { ElementDetails };
export type { ElementDetailsProps };

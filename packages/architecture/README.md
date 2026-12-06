# @ryangreenup/architecture

A small architecture description language: describe a system once, as data, and
draw views of it as architecture documents. The specification says what exists
and how it communicates. It holds no colours, icons or coordinates; the renderer
infers them from each element's kind, and ELK (through `@ryangreenup/diagram`)
lays it out.

## The specification

`ArchitectureDocument` is a Zod 4 schema with four concerns:

| Concern       | Fields                                                     |
| ------------- | ---------------------------------------------------------- |
| System        | `system`: purpose, context, goals and guarantees           |
| Structure     | `nodes` (with `kind` and `parentId`) and `boundaries`      |
| Relationships | `relationships`: kind, mode, protocol, label and payloads  |
| Presentation  | `views` (lanes, numbered details, sections), `deployments` |

`parseArchitecture(input)` applies defaults and runs the checks JSON Schema
cannot express: unique ids, known references (relationships, boundaries,
parents, lanes, details, guarantee scopes, deployment units), no containment
cycles, and each node placed in one lane at most. `architectureJsonSchema()`
returns the input schema as draft 2020-12, for editor completion and structured
model output.

`examples/` holds two documents, also exported as
`@ryangreenup/architecture/examples`: `atlas` (swimlanes) and `docsPlatform`
(nested boundaries).

## Views

```tsx
import { ArchitectureView, parseArchitecture } from "@ryangreenup/architecture";

const result = parseArchitecture(yamlOrJson);
if (result.success) {
  return <ArchitectureView architecture={result.data} viewId="overview" />;
}
```

A view draws its diagram and the `sections` it lists: `context`, `goals`,
`description` (the `detailIds`, numbered in the diagram too), `guarantees`,
`legend`, `deployment` and `extensions`.

- `swimlane` (the default) draws each lane as a full-width row, in order. A
  boundary is drawn when all its nodes share a lane.
- `layered` ignores lanes and draws boundaries as nested containers.
- A node with children (`parentId`) is drawn as a container in both.
- `direction` is `top-down` or `left-right`.

## Visual grammar

Each node kind belongs to a category, and the category sets the colour, the icon
and the legend entry:

| Category              | Kinds                               |
| --------------------- | ----------------------------------- |
| Clients & actors      | `actor`, `client`                   |
| Ingress & routing     | `gateway`                           |
| Core services         | `service`, `component`              |
| Data & state          | `database`, `cache`, `object-store` |
| Background processing | `worker`, `queue`                   |
| External integrations | `external-system`                   |

Colours are mixed over the design-system tokens (`--card`, `--border`,
`--muted-foreground`), so they follow the theme. Set `--arch-clients`,
`--arch-ingress`, `--arch-core`, `--arch-data`, `--arch-background` or
`--arch-external` to change a category's accent. Asynchronous relationships are
dashed; a relationship's `label` is drawn on it.

## Layers

- `schema.ts`, `validate.ts`: the specification. No Solid imports.
- `view-model.ts`: one view as an ELK graph plus the lookups its renderers need.
  Lanes are ELK partitions; `stretchLanes` widens them after layout and
  `laneLayouter` wraps an ELK instance to do so.
- `architecture-view.tsx` and the renderers: the Solid document.

## Not yet

Markdown, Mermaid and LikeC4 output; overlapping boundaries (a node belongs to
one boundary); and code-level diagrams.

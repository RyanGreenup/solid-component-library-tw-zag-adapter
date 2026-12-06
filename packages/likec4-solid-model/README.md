# @ryangreenup/likec4-solid-model

Solid 2 components that draw a [LikeC4](https://likec4.dev) model from its data,
with no React and no web component. They are built from the adapter's own
components and styled with the tokens of `@ryangreenup/design-system`, so a
change of theme restyles them.

- `ModelExplorer`: a view switcher, a view diagram, element search and element
  details around one shared selection
- `ModelDiagram`: one layouted view as SVG, with a zoom toolbar. Nodes are
  buttons; the edges and nodes connected to the selection stay highlighted while
  the rest dims
- `ElementSearch`: a searchable, virtualized list of elements
- `ElementDetails`: one element's kind, technology, description, parent,
  children, relationships and views
- `ModelSummary`: elements and relationships counted by kind
- `createStoreAccessor`: reads a framework-neutral store, such as a nanostores
  atom, as a Solid accessor
- `neighborhood`, `paddedViewBox`, `paintOrder`, `splinePath`, `truncate`,
  `countByKind`: the pure helpers the components use

The stories in `apps/storybook/web` (`src/stories/likec4-model.stories.tsx`)
show each component against the model in
`apps/storybook/web/diagrams/workspace`.

For the LikeC4 web component, which draws the same views with LikeC4's own React
renderer, see `@ryangreenup/likec4-solid`.

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `>=2.0.0` are peer dependencies.
`likec4` is a peer dependency too, for the model types only. The application
adds the LikeC4 Vite plugin, which provides the model as a nanostores atom in
the `likec4:model/<project>` module; see the README of
`@ryangreenup/likec4-solid` for the plugin setup.

## Usage

```tsx
import {
  createStoreAccessor,
  ModelExplorer,
} from "@ryangreenup/likec4-solid-model";
import { $likec4model } from "likec4:model/workspace";

export function Architecture() {
  // Follows the store, so the explorer updates when Vite reloads the model.
  const model = createStoreAccessor($likec4model);
  return <ModelExplorer model={model()} initialViewId="index" />;
}
```

The parts work on their own. `ModelDiagram` takes any layouted view, such as
`model.findView("index").$layouted`, and the selection as a fully qualified
element name with `onSelect` and `onClear`. `ElementSearch` and `ElementDetails`
take the same selection, so a page can arrange them as it likes.

## Components it is built from

| Part                                 | Component                        |
| ------------------------------------ | -------------------------------- |
| View switcher                        | `SegmentGroup` (`segment-group`) |
| Zoom toolbar, element and view links | `Button` (`button`)              |
| Diagram viewport                     | `ScrollArea` (`scroll-area`)     |
| Element search                       | `SearchableList` (`combobox`)    |
| Kind and relationship labels         | `Badge` (`badge`)                |
| Summary tables                       | `Table` (`table`)                |

A diagram node stays a native `<button>` inside the SVG: it is a coloured box
sized by the layout, not one of the design system's buttons.

## Styles

The package ships no stylesheet. Import Tailwind and
`@ryangreenup/design-system`, and add this package and the adapter components to
Tailwind's scan with `@source`, as `apps/storybook/web/src/index.css` does.

Parts carry `data-slot`: `likec4-explorer`, `likec4-diagram`,
`likec4-diagram-toolbar`, `likec4-diagram-container`, `likec4-diagram-edge`,
`likec4-diagram-node`, `likec4-element-details` and `likec4-summary`. Nodes and
edges also carry `data-selected`, `data-active` and `data-dimmed`.

## Origin

Adapted from `@rs/likec4-solid-model` in the c4 diagrams workspace. The store
adapter, the geometry helpers and their tests are unchanged. The components
differ in these ways:

- They are built from the adapter components above. The source drew its own
  buttons, tabs, search field, badges and tables.
- The look comes from design-system token classes. The source shipped
  `styles.css` with `lsm-` classes and its own colour variables; there is no
  stylesheet to import now.
- `ElementSearch` matches the search text as one phrase against an element's
  title, kind, technology and name. The source matched each word separately and
  also searched descriptions. The list is virtualized, so the `limit` prop and
  the result count are gone; `listHeight` and `class` are new. `matchesQuery` is
  no longer exported.
- The view switcher is a radio group, not a row of toggle buttons.

## Scripts

- `pnpm run test`: run the unit tests with Vitest
- `pnpm run check-types`: check TypeScript
- `pnpm run lint`: run type-aware linting and check formatting

## Limits

- The package has no component tests of its own. The Storybook stories cover
  selection, the view switcher, search and the summary in Chromium.
- Only the `muted` node colour is told apart; every other LikeC4 colour draws as
  the primary colour.
- Diagram text is not measured: container titles are cut to an estimated width.

# @ryangreenup/diagram

SolidJS 2 diagrams: a graph laid out by [ELK](https://github.com/kieler/elkjs)
and drawn as SVG, with pan and zoom, themed from the
`@ryangreenup/design-system` tokens.

- `Diagram`: lays out an `ElkNode` graph and draws its nodes, groups, edges and
  bands
- `PanZoomSvg`: the SVG host, with wheel zoom, drag pan and double-click reset
- `NodeBox`, `GroupBox`, `EdgePath`: the default renderers
- Core, with no Solid imports: `runLayout`, `flatten`, `edgePoints`, `edgePath`,
  `bandBoxes`, and `Router`, an orthogonal A\* edge router

The stories in `apps/storybook/web` (`src/stories/diagram.stories.tsx`) show
each feature.

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `>=2.0.0` are peer dependencies.
`elkjs` is a regular dependency; the ELK types that appear in props (`ElkNode`,
`ElkExtendedEdge`, `LayoutOptions`) are re-exported from this package.

## Usage

```tsx
import { Diagram } from "@ryangreenup/diagram";

const graph = {
  id: "root",
  layoutOptions: { "elk.algorithm": "layered", "elk.direction": "RIGHT" },
  children: [
    { id: "a", width: 150, height: 30 },
    { id: "b", width: 150, height: 30 },
  ],
  edges: [{ id: "a-b", sources: ["a"], targets: ["b"] }],
};

export function Example() {
  return (
    <Diagram
      graph={graph}
      meta={{ a: { lines: ["queue", "a"], group: "queue", badge: "×2" } }}
      fallback={<p>Laying out…</p>}
    />
  );
}
```

A node with children is drawn as a group. `bands` draws labelled boxes behind
sets of top-level nodes.

## What runs when

- A new `graph` object, new `layoutOptions` or a new `elk` runs the layout
  again. ELK gets a copy, so the graph you pass is never changed. Elements are
  keyed by node and edge id, so the existing ones move; they are not recreated.
- `meta`, `accentFor`, `tagColorFor` and `bands` redraw only what reads them.
  The layout does not run.
- Pan and zoom change only the `viewBox`.

`tests/diagram.test.tsx` asserts each of these.

## Props

- `elk`: the ELK instance to use, for example the Web Worker build. Without it,
  the bundled build is loaded on first use.
- `layoutOptions`: options for the whole layout. Options set on the graph win.
- `accentFor(group)`: the accent colour for a `NodeMeta.group`. By default a
  group gets one of the `--chart-1` to `--chart-5` tokens.
- `tagColorFor(tag)`: the colour of a `NodeMeta.tag` pill.
- `renderNode`, `renderGroup`, `renderEdge`: components that replace the
  defaults. A node or group renderer draws from the element's top-left corner;
  the diagram positions it.
- `view`, `defaultView`, `onViewChange`: the pan and zoom state, controlled or
  not. `api` receives `fit()` and `reset()`.

## Origin

Ported from the `elk-js-example` prototype (Solid 1.9). `vendor/ortho-router.ts`
is that prototype's router with only the non-null assertions and return types
the strict compiler options need, so the lint config skips it. The diagram does
not use the router: ELK routes its edges.

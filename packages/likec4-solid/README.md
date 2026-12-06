# @ryangreenup/likec4-solid

Solid 2 components that render [LikeC4](https://likec4.dev) views through the
LikeC4 web components. LikeC4 draws its diagrams with React; the web component
keeps that React tree inside a custom element, so a Solid app only sets
attributes on it.

- `createLikeC4View`: binds a component to one custom element and registers the
  element on first render in the browser, never during SSR
- `LikeC4View`: renders an element that is already registered, by tag name
- `createDocumentColorScheme`: follows a `light` or `dark` attribute on
  `<html>`, so diagrams track a site theme toggle
- `browserAttribute`, `parseColorScheme`: the attribute conversions the
  components use

The story in `apps/storybook/web` (`src/stories/likec4.stories.tsx`) shows the
component against the model in `apps/storybook/web/diagrams/workspace`.

## Requirements

SolidJS 2: `solid-js` and `@solidjs/web` `>=2.0.0` are peer dependencies. The
package does not depend on `likec4`. The application installs it and adds its
Vite plugin, which provides the `likec4:webcomponents/<project>` module:

```ts
import { LikeC4VitePlugin } from "likec4/vite-plugin";

export default defineConfig({
  plugins: [LikeC4VitePlugin({ workspace: "diagrams/workspace" })],
});
```

`<project>` is the `name` in that workspace's `likec4.config.json`. For the
module types, add `/// <reference types="likec4/vite-plugin-modules" />` to a
declaration file.

## Usage

```tsx
import {
  createDocumentColorScheme,
  createLikeC4View,
} from "@ryangreenup/likec4-solid";
import { defineWebcomponent } from "likec4:webcomponents/workspace";

const WorkspaceView = createLikeC4View({
  tag: "likec4-workspace-view",
  define: defineWebcomponent,
});

export function Landscape() {
  const colorScheme = createDocumentColorScheme();
  return <WorkspaceView viewId="index" colorScheme={colorScheme()} />;
}
```

| Prop             | Attribute         | Default   |
| ---------------- | ----------------- | --------- |
| `viewId`         | `view-id`         | required  |
| `browser`        | `browser`         | `true`    |
| `dynamicVariant` | `dynamic-variant` | `diagram` |
| `colorScheme`    | `color-scheme`    | system    |
| `class`          | `class`           | none      |

`browser` controls whether a click on the diagram opens the views browser.
`dynamicVariant` applies to dynamic views only.

## Origin

Copied from `@rs/likec4-solid` in the c4 diagrams workspace. The source and
tests are unchanged; only the package name, the workspace configuration packages
and the peer ranges differ. Like the other workspace packages here, it exports
its source and has no build step.

## Scripts

- `pnpm run test`: run the unit tests with Vitest
- `pnpm run check-types`: check TypeScript
- `pnpm run lint`: run type-aware linting and check formatting

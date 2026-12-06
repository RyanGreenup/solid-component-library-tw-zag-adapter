/* @jsxImportSource @solidjs/web */
// The pragma keeps Solid JSX types when a React-configured app type-checks this source.
import type { Component } from "solid-js";

import { dynamic, isServer } from "@solidjs/web";

import type { LikeC4ViewOptions } from "./attributes";

import { browserAttribute } from "./attributes";

/** Props for {@link LikeC4View}. */
export interface LikeC4ViewProps extends LikeC4ViewOptions {
  /** Name the custom element was registered under, such as `likec4-view`. */
  tag: string;
  /** Class names for the custom element. */
  class?: string;
}

/** Props for a component returned by {@link createLikeC4View}. */
export type BoundLikeC4ViewProps = Omit<LikeC4ViewProps, "tag">;

/** A custom element name and the function that registers it. */
export interface LikeC4ViewDefinition {
  /** Custom element name; it must contain a hyphen. */
  tag: string;
  /**
   * Registers the custom element, such as `defineWebcomponent` from the
   * `likec4:webcomponents/<project>` Vite module. Called once in the browser.
   */
  define: (tag: string) => unknown;
}

/**
 * Renders a registered LikeC4 web component. Props map to element
 * attributes and update the element when they change.
 * @param props - The element name and view settings.
 * @returns The custom element.
 */
export const LikeC4View: Component<LikeC4ViewProps> = (props) => {
  const Element = dynamic(() => props.tag);
  return (
    <Element
      class={props.class}
      view-id={props.viewId}
      browser={browserAttribute(props.browser)}
      dynamic-variant={props.dynamicVariant}
      color-scheme={props.colorScheme}
    />
  );
};

/**
 * Creates a view component bound to one custom element. The element is
 * registered on first render in the browser, never during SSR.
 * @param definition - The element name and its registration function.
 * @returns A component that renders views through that element.
 */
export function createLikeC4View(
  definition: Readonly<LikeC4ViewDefinition>,
): Component<BoundLikeC4ViewProps> {
  return (props) => {
    if (!isServer && customElements.get(definition.tag) === undefined) {
      definition.define(definition.tag);
    }
    return <LikeC4View {...props} tag={definition.tag} />;
  };
}

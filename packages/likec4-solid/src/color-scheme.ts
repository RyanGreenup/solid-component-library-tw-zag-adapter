import type { Accessor } from "solid-js";

import { createSignal, onSettled } from "solid-js";

import type { LikeC4ColorScheme } from "./attributes";

import { parseColorScheme } from "./attributes";

/** Options for {@link createDocumentColorScheme}. */
export interface DocumentColorSchemeOptions {
  /** Attribute on `<html>` that holds `light` or `dark` (default `data-theme`). */
  attribute?: string;
  /** Scheme used before the page sets the attribute (default `light`). */
  fallback?: LikeC4ColorScheme;
}

/**
 * Tracks the page color scheme from an attribute on `<html>`, so diagrams
 * follow a site theme toggle instead of the system preference.
 * @param options - Which attribute to watch and the fallback scheme.
 * @returns An accessor for the current scheme.
 */
export function createDocumentColorScheme(
  options: Readonly<DocumentColorSchemeOptions> = {},
): Accessor<LikeC4ColorScheme> {
  const attribute = options.attribute ?? "data-theme";
  const fallback = options.fallback ?? "light";
  const root =
    typeof document === "undefined" ? undefined : document.documentElement;
  const [scheme, setScheme] = createSignal<LikeC4ColorScheme>(
    parseColorScheme(root?.getAttribute(attribute), fallback),
  );

  if (root !== undefined) {
    onSettled(() => {
      const observer = new MutationObserver(() => {
        setScheme(parseColorScheme(root.getAttribute(attribute), fallback));
      });
      observer.observe(root, {
        attributes: true,
        attributeFilter: [attribute],
      });
      return () => {
        observer.disconnect();
      };
    });
  }

  return scheme;
}

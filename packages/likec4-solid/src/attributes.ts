/** Color schemes accepted by the LikeC4 web component `color-scheme` attribute. */
export type LikeC4ColorScheme = "light" | "dark";

/** How a dynamic view is rendered, matching the `dynamic-variant` attribute. */
export type LikeC4DynamicVariant = "diagram" | "sequence";

/** View settings the LikeC4 web component reads from its attributes. */
export interface LikeC4ViewOptions {
  /** Id of the view to render. The element falls back to `index`. */
  viewId: string;
  /** Whether clicking the diagram opens the views browser (default `true`). */
  browser?: boolean;
  /** Render a dynamic view as a diagram or a sequence (default `diagram`). */
  dynamicVariant?: LikeC4DynamicVariant;
  /** Force a color scheme; the element follows the system when unset. */
  colorScheme?: LikeC4ColorScheme;
}

/**
 * Converts the `browser` option to its attribute value.
 *
 * The element treats a missing `browser` attribute as `true`, so `false` must
 * be written as the string `"false"` rather than removing the attribute.
 * @param browser - The `browser` option; omit it to keep the default.
 * @returns The attribute value to set on the element.
 */
export function browserAttribute(browser?: boolean): "true" | "false" {
  return browser === false ? "false" : "true";
}

/**
 * Parses a light or dark color scheme from an attribute value, such as the
 * `data-theme` attribute Starlight sets on `<html>`.
 * @param value - The attribute value; `null` when the attribute is missing.
 * @param fallback - The scheme to use when the value is missing or unrecognized.
 * @returns The scheme named by the value, or the fallback.
 */
export function parseColorScheme(
  value: string | null | undefined,
  fallback: LikeC4ColorScheme,
): LikeC4ColorScheme {
  return value === "light" || value === "dark" ? value : fallback;
}

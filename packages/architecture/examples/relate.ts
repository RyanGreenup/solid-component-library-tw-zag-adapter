import type { ArchitectureInput } from "../src";

type RelationshipInput = NonNullable<
  ArchitectureInput["relationships"]
>[number];

/**
 * A relationship whose id is `source-target`.
 *
 * @param source - The node the relationship starts at.
 * @param target - The node it points to.
 * @param rest - The kind and any other fields.
 * @returns The relationship.
 */
function relate(
  source: string,
  target: string,
  rest: Omit<RelationshipInput, "id" | "source" | "target">,
): RelationshipInput {
  return { id: `${source}-${target}`, source, target, ...rest };
}

export { relate };

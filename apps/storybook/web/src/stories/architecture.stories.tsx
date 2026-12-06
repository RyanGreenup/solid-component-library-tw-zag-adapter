/**
 * Architecture documents from `@ryangreenup/architecture`: one system
 * specification, drawn as a view with its context, goals and descriptions.
 */
import type { Architecture } from "@ryangreenup/architecture";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { ArchitectureView, parseArchitecture } from "@ryangreenup/architecture";
import { atlas, docsPlatform } from "@ryangreenup/architecture/examples";
import { expect, waitFor } from "storybook/test";

const parse = (input: unknown): Architecture => {
  const result = parseArchitecture(input);
  if (!result.success) {
    throw result.error;
  }
  return result.data;
};

const ATLAS = parse(atlas);
const LANES = ATLAS.views[0]?.lanes.length ?? 0;
const BOUNDARIES = docsPlatform.boundaries.length;
const DOCS = parse(docsPlatform);

const meta = {
  title: "Diagrams/Architecture",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** Swimlanes, one per layer, with every section of the document. */
export const Swimlanes: Story = {
  render: () => <ArchitectureView architecture={ATLAS} viewId="overview" />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await waitFor(async () => {
      await expect(
        canvasElement.querySelectorAll('[data-region="lane"]'),
      ).toHaveLength(LANES);
    });
  },
};

/** The same document, as a left-to-right view without lanes. */
export const SecondView: Story = {
  render: () => <ArchitectureView architecture={ATLAS} viewId="data-flow" />,
};

/** Nested boundaries: a pod holding the serving and sync planes. */
export const Boundaries: Story = {
  render: () => <ArchitectureView architecture={DOCS} />,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await waitFor(async () => {
      await expect(
        canvasElement.querySelectorAll('[data-region="boundary"]'),
      ).toHaveLength(BOUNDARIES);
    });
  },
};

export default meta;

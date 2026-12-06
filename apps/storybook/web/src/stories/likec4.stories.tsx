/**
 * The LikeC4 view of `@ryangreenup/likec4-solid`. The model it draws is the
 * `workspace` project in `diagrams/workspace`, which the LikeC4 Vite plugin
 * compiles into the `likec4:webcomponents/workspace` module.
 */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  createDocumentColorScheme,
  createLikeC4View,
} from "@ryangreenup/likec4-solid";
import { defineWebcomponent } from "likec4:webcomponents/workspace";
import { expect, waitFor } from "storybook/test";

const TAG = "likec4-workspace-view";

/** The view element of the `workspace` project, registered on first render. */
const WorkspaceView = createLikeC4View({
  tag: TAG,
  define: defineWebcomponent,
});

/** The element sizes itself from the view; the frame only caps its width. */
const Frame = (props: { children: JSX.Element }): JSX.Element => (
  <div class="w-full max-w-3xl bg-background p-4 text-foreground">
    {props.children}
  </div>
);

/** Follows the `data-theme` attribute of `<html>` instead of the system. */
const ThemedView = (): JSX.Element => {
  const colorScheme = createDocumentColorScheme();
  return <WorkspaceView colorScheme={colorScheme()} viewId="index" />;
};

const meta = {
  title: "Diagrams/LikeC4",
  component: WorkspaceView,
  parameters: { layout: "padded" },
  args: { viewId: "index" },
  argTypes: {
    viewId: { control: "select", options: ["index", "diagrams", "render"] },
    colorScheme: { control: "inline-radio", options: ["light", "dark"] },
    dynamicVariant: {
      control: "inline-radio",
      options: ["diagram", "sequence"],
    },
  },
  render: (args) => (
    <Frame>
      <WorkspaceView {...args} />
    </Frame>
  ),
} satisfies Meta<typeof WorkspaceView>;

type Story = StoryObj<typeof meta>;

/** The landscape view. A click on the diagram opens the views browser. */
export const Landscape: Story = {
  // LikeC4 draws the diagram in a shadow root of its own, nested in the
  // element's shadow root.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const view = canvasElement.querySelector(TAG);

    await expect(view?.getAttribute("view-id")).toBe("index");
    await expect(view?.getAttribute("browser")).toBe("true");
    await waitFor(async () => {
      const diagram =
        view?.shadowRoot?.querySelector(".likec4-view")?.shadowRoot;

      await expect(
        diagram?.querySelectorAll(".react-flow__node").length,
      ).toBeGreaterThan(0);
    });
  },
};

/** A second view of the same model, scoped to three elements. */
export const ScopedView: Story = {
  args: { viewId: "diagrams" },
};

/** `browser={false}` leaves the diagram static: a click does nothing. */
export const WithoutBrowser: Story = {
  args: { browser: false },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const view = canvasElement.querySelector(TAG);

    await expect(view?.getAttribute("browser")).toBe("false");
  },
};

export const Dark: Story = {
  args: { colorScheme: "dark" },
};

/** A dynamic view drawn as a diagram, its default variant. */
export const Dynamic: Story = {
  args: { viewId: "render" },
};

/** The same dynamic view drawn as a sequence. */
export const DynamicSequence: Story = {
  args: { dynamicVariant: "sequence", viewId: "render" },
};

/** `createDocumentColorScheme` tracks a theme attribute on `<html>`. */
export const FollowsDocumentTheme: Story = {
  render: () => (
    <Frame>
      <ThemedView />
    </Frame>
  ),
};

export default meta;

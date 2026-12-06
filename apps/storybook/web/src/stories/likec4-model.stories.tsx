/**
 * The model components of `@ryangreenup/likec4-solid-model`, drawn with Solid
 * from the model data instead of the LikeC4 web component. The model is the
 * `workspace` project in `diagrams/workspace`; the LikeC4 Vite plugin serves
 * it as a store in the `likec4:model/workspace` module.
 */
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import {
  createStoreAccessor,
  ElementDetails,
  ElementSearch,
  ModelDiagram,
  ModelExplorer,
  ModelSummary,
} from "@ryangreenup/likec4-solid-model";
import { $likec4model } from "likec4:model/workspace";
import { createMemo, createSignal, Show } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";

const Frame = (props: { children: JSX.Element }): JSX.Element => (
  <div class="w-full max-w-4xl bg-background p-4 text-foreground">
    {props.children}
  </div>
);

/** The whole explorer: views, diagram, search and details on one selection. */
const Explorer = (): JSX.Element => {
  const model = createStoreAccessor($likec4model);
  return <ModelExplorer model={model()} />;
};

/** One view on its own, with the selection kept by the story. */
const Diagram = (): JSX.Element => {
  const model = createStoreAccessor($likec4model);
  const [selected, setSelected] = createSignal<string>();
  const view = createMemo(() => model().findView("index"));
  return (
    <Show when={view()}>
      {(current) => (
        <ModelDiagram
          label={current().titleOrId}
          onClear={() => {
            setSelected();
          }}
          onSelect={(fqn) => {
            setSelected(fqn);
          }}
          selected={selected()}
          view={current().$layouted}
        />
      )}
    </Show>
  );
};

/** The search list beside the details of the element it selects. */
const SearchAndDetails = (): JSX.Element => {
  const model = createStoreAccessor($likec4model);
  const [selected, setSelected] = createSignal<string | undefined>("echarts");
  const elements = createMemo(() => [...model().elements()]);
  const element = createMemo(() => {
    const fqn = selected();
    return fqn === undefined
      ? undefined
      : (model().findElement(fqn) ?? undefined);
  });
  return (
    <div class="grid grid-cols-2 items-start gap-4">
      <ElementSearch
        elements={elements()}
        onSelect={(fqn) => {
          setSelected(fqn);
        }}
        selected={selected()}
      />
      <ElementDetails
        element={element()}
        onSelectElement={(fqn) => {
          setSelected(fqn);
        }}
      />
    </div>
  );
};

const Summary = (): JSX.Element => {
  const model = createStoreAccessor($likec4model);
  return <ModelSummary model={model()} />;
};

const meta = {
  title: "Diagrams/LikeC4 model",
  parameters: { layout: "padded" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

/** A click on a node selects its element everywhere. */
export const ExplorerStory: Story = {
  name: "Explorer",
  render: () => (
    <Frame>
      <Explorer />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: /^Charts/u }));

    await expect(
      await canvas.findByRole("heading", { name: "Charts" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Clear selection" }),
    ).toBeVisible();
  },
};

/** The view switcher is a segment group: one radio per view. */
export const SwitchView: Story = {
  render: () => (
    <Frame>
      <Explorer />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      within(canvas.getByRole("radiogroup", { name: "Views" })).getByText(
        "LikeC4 views",
      ),
    );

    await waitFor(async () => {
      await expect(
        canvasElement.querySelector('svg[aria-label="LikeC4 views"]'),
      ).toBeVisible();
    });
    await expect(
      canvas.queryByRole("button", { name: /^Charts/u }),
    ).not.toBeInTheDocument();
  },
};

export const DiagramStory: Story = {
  name: "Diagram",
  render: () => (
    <Frame>
      <Diagram />
    </Frame>
  ),
};

export const SearchAndDetailsStory: Story = {
  name: "Search and details",
  render: () => (
    <Frame>
      <SearchAndDetails />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByRole("combobox"), "tanstack");
    await userEvent.click(
      await canvas.findByRole("option", { name: /TanStack bindings/u }),
    );

    await expect(
      await canvas.findByRole("heading", { name: "TanStack bindings" }),
    ).toBeVisible();
  },
};

export const SummaryStory: Story = {
  name: "Summary",
  render: () => (
    <Frame>
      <Summary />
    </Frame>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("table", { name: "Elements by kind" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("table", { name: "Relationships by kind" }),
    ).toBeVisible();
  },
};

export default meta;

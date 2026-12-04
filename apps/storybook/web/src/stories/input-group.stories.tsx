/**
 * The input group, ported from nov-14's showcase demos. comp-lib has no field
 * component, so the invalid example pairs it with a plain label.
 */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import CopyIcon from "@lucide/solid/icons/copy";
import SearchIcon from "@lucide/solid/icons/search";
import SendIcon from "@lucide/solid/icons/send";
import XIcon from "@lucide/solid/icons/x";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@ryangreenup/zag-framework-adapter-input-group";
import { createSignal } from "solid-js";
import { expect, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/InputGroup",
  component: InputGroup,
  parameters: { layout: "centered" },
  args: { class: "w-80" },
} satisfies Meta<typeof InputGroup>;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <InputGroup {...args}>
      <InputGroupAddon>
        <SearchIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput aria-label="Search" placeholder="Search" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>12 results</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
  // A click on an addon focuses the input, as a click on a label does.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("12 results"));

    await expect(canvas.getByRole("textbox", { name: "Search" })).toHaveFocus();
  },
};

/** A search box with a clear button, as a flame graph header has. */
export const SearchWithClear: Story = {
  render: (args) => {
    const [query, setQuery] = createSignal("handleRequest");
    return (
      <InputGroup {...args}>
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Search"
          placeholder="Search..."
          type="search"
          value={query()}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label="Clear search"
            disabled={query() === ""}
            size="icon-xs"
            onClick={() => {
              setQuery("");
            }}
          >
            <XIcon aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    );
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));

    await expect(canvas.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "",
    );
  },
};

export const WithText: Story = {
  render: (args) => (
    <InputGroup {...args}>
      <InputGroupAddon>
        <InputGroupText>https://</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput aria-label="Website" placeholder="example" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>.com</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const WithButton: Story = {
  render: (args) => (
    <InputGroup {...args}>
      <InputGroupInput
        aria-label="Invite link"
        readonly
        value="https://example.com/invite/4f2a"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton aria-label="Copy" size="icon-xs">
          <CopyIcon aria-hidden="true" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div class="flex w-80 flex-col gap-3">
      <InputGroup {...args} size="sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Small" placeholder="Small" />
      </InputGroup>
      <InputGroup {...args} size="md">
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Medium" placeholder="Medium" />
      </InputGroup>
      <InputGroup {...args} size="lg">
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Large" placeholder="Large" />
      </InputGroup>
    </div>
  ),
};

export const WithTextarea: Story = {
  render: (args) => (
    <InputGroup {...args}>
      <InputGroupTextarea aria-label="Message" placeholder="Write a message" />
      <InputGroupAddon align="block-end">
        <InputGroupText>Markdown is supported</InputGroupText>
        <InputGroupButton class="ms-auto" size="sm" variant="default">
          <SendIcon aria-hidden="true" />
          Send
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const Invalid: Story = {
  render: (args) => (
    <div class="grid w-80 gap-2 text-sm">
      <span class="font-medium">Website</span>
      <InputGroup {...args}>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-invalid="true"
          aria-label="Website"
          value="not a domain"
        />
      </InputGroup>
      <span class="text-destructive">Enter a valid domain.</span>
    </div>
  ),
};

export default meta;

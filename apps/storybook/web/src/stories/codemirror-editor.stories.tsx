/**
 * The headless CodeMirror editor of `@ryangreenup/codemirror-editor`, set up
 * with `@ryangreenup/codemirror-config` and `@ryangreenup/codemirror-org-mode`.
 * Ported from nov-14's showcase demos. The editor builds its view one frame
 * after mounting, so each test first waits for the labelled textbox.
 */
import type { Meta, StoryObj } from "storybook-solidjs-vite";

import { expect, userEvent, waitFor, within } from "storybook/test";

import {
  CodeMirrorMarkdownDemo,
  CodeMirrorPlainDemo,
  CodeMirrorReadOnlyDemo,
} from "./codemirror-editor/demos";

// Every story renders a whole demo, so the meta names no component and the
// stories take no args.
const meta = {
  title: "Components/CodeMirror",
  parameters: { layout: "centered" },
} satisfies Meta;

type Story = StoryObj<typeof meta>;

interface PlayContext {
  canvasElement: HTMLElement;
}

/** Markdown highlighting, folding, history, optional Vim and the org outline keys. */
export const Default: Story = {
  render: () => <CodeMirrorMarkdownDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("textbox", { name: "Markdown source" });
    const lineNumbers = canvas.getByRole("button", { name: "Line numbers" });

    await expect(lineNumbers).toHaveAttribute("aria-pressed", "true");
    await expect(canvasElement.querySelector(".cm-lineNumbers")).not.toBeNull();

    await userEvent.click(lineNumbers);

    await expect(lineNumbers).toHaveAttribute("aria-pressed", "false");
    await waitFor(async () => {
      await expect(canvasElement.querySelector(".cm-lineNumbers")).toBeNull();
    });
  },
};

/** Tab on a heading folds its subtree, as in Org mode. */
export const OrgFolding: Story = {
  render: () => <CodeMirrorMarkdownDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", {
      name: "Markdown source",
    });
    // The cursor starts at the top, on the first heading
    editor.focus();
    await userEvent.keyboard("{Tab}");

    await waitFor(async () => {
      await expect(
        canvasElement.querySelector(".cm-foldPlaceholder"),
      ).not.toBeNull();
    });
  },
};

/** `readOnly` blocks edits but keeps the selection, folding and scrolling. */
export const ReadOnly: Story = {
  render: () => <CodeMirrorReadOnlyDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const editor = await within(canvasElement).findByRole("textbox", {
      name: "Read-only Markdown",
    });

    await expect(editor).toHaveAttribute("contenteditable", "false");
  },
};

/** The bare component: only the theme extension, so no gutter or highlighting. */
export const Plain: Story = {
  render: () => <CodeMirrorPlainDemo />,
  play: async ({ canvasElement }: PlayContext) => {
    const editor = await within(canvasElement).findByRole("textbox", {
      name: "Plain text",
    });

    await expect(editor).toHaveAttribute("contenteditable", "true");
    await expect(canvasElement.querySelector(".cm-gutters")).toBeNull();
  },
};

export default meta;

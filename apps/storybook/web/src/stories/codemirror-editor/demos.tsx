/**
 * The CodeMirror editors behind the stories, ported from nov-14's showcase
 * demos. comp-lib has no toggle component, so the toolbar uses the adapter's
 * `Button` with `aria-pressed`.
 */
import type { JSX } from "@solidjs/web";

import {
  cssVariablesTheme,
  markdownEditorConfig,
  setLineNumbers,
  setVim,
} from "@ryangreenup/codemirror-config";
import { CodeMirror, useCodeMirror } from "@ryangreenup/codemirror-editor";
import { orgMode } from "@ryangreenup/codemirror-org-mode";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { cn } from "cn";
import { createSignal } from "solid-js";

const INITIAL_MARKDOWN = `# Headless CodeMirror

Edit this **Markdown** document. The colours come from the design system, so
the editor follows the theme picked in the toolbar.

## Org outline

Press Tab on a heading to cycle the fold.

## Subtree moves

Alt with the arrow keys promotes, demotes and moves a whole subtree.
`;

const PLAIN_TEXT = `No extensions beyond the theme: no highlighting, history or keymap.

The caller adds every editing behaviour as an ordinary CodeMirror extension.
`;

const NEWLINE = "\n";

/** The frame around the toolbar, label and editor. */
const ROOT_CLASS =
  "flex w-[42rem] max-w-full flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50";

/*
 * `@rs/codemirror-config` reads every editor colour from a `--cm-*` custom
 * property. Pointing each one at a design-system token here is all the theming
 * the editor needs: the tokens change with `data-theme` and the colour scheme,
 * and the editor follows with nothing to rebuild.
 */
const THEME_CLASS = [
  "[--cm-bg:var(--card)] [--cm-fg:var(--card-foreground)]",
  "[--cm-caret:var(--foreground)] [--cm-cursor:var(--foreground)]",
  "[--cm-selection-bg:color-mix(in_oklab,var(--primary)_25%,transparent)]",
  "[--cm-selection-match-bg:color-mix(in_oklab,var(--primary)_12%,transparent)]",
  "[--cm-matching-bracket-bg:color-mix(in_oklab,var(--ring)_40%,transparent)]",
  "[--cm-active-line-bg:color-mix(in_oklab,var(--muted)_60%,transparent)]",
  "[--cm-active-line-gutter-bg:var(--accent)]",
  "[--cm-gutter-bg:var(--muted)] [--cm-gutter-fg:var(--muted-foreground)] [--cm-gutter-border:var(--border)]",
  "[--cm-fold-bg:var(--muted)] [--cm-fold-fg:var(--muted-foreground)] [--cm-fold-border:var(--border)]",
  "[--cm-panel-bg:var(--muted)] [--cm-panel-fg:var(--foreground)] [--cm-panel-border:var(--border)]",
  "[--cm-tooltip-bg:var(--popover)] [--cm-tooltip-border:var(--border)]",
  "[--cm-autocomplete-selected-bg:var(--accent)] [--cm-autocomplete-selected-fg:var(--accent-foreground)]",
].join(" ");

/*
 * CodeMirror injects its base theme as unlayered CSS, which outranks Tailwind's
 * layered utilities. A utility that replaces one of its declarations therefore
 * needs the important flag.
 */
const LAYOUT_CLASS =
  "min-h-0 flex-1 text-sm [&_.cm-editor]:h-full [&_.cm-focused]:outline-none! [&_.cm-scroller]:font-mono! [&_.cm-content]:py-3!";

/** Colours for the `tok-*` classes that the Markdown highlighter emits. */
const SYNTAX_CLASS = [
  "[&_.tok-heading]:font-semibold [&_.tok-heading]:text-primary",
  "[&_.tok-strong]:font-bold [&_.tok-emphasis]:italic [&_.tok-strikethrough]:line-through",
  "[&_.tok-link]:text-primary [&_.tok-link]:underline",
  "[&_.tok-url]:text-muted-foreground [&_.tok-meta]:text-muted-foreground",
  "[&_.tok-comment]:text-muted-foreground [&_.tok-comment]:italic",
  "[&_.tok-keyword]:text-primary",
].join(" ");

const CONTENT_CLASS = cn(THEME_CLASS, LAYOUT_CLASS, SYNTAX_CLASS);

const LABEL_CLASS =
  "border-b border-border px-4 py-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase";

interface ToggleButtonProps {
  children: JSX.Element;
  onPressedChange: (pressed: boolean) => void;
  pressed: boolean;
}

/** A two-state button: `aria-pressed` carries the state, the variant shows it. */
const ToggleButton = (props: ToggleButtonProps): JSX.Element => (
  <Button
    aria-pressed={props.pressed ? "true" : "false"}
    onClick={() => {
      props.onPressedChange(!props.pressed);
    }}
    size="sm"
    variant={props.pressed ? "secondary" : "outline"}
  >
    {props.children}
  </Button>
);

interface OptionsToolbarProps {
  lineNumbersOn: boolean;
  onLineNumbersChange: (enabled: boolean) => void;
  onVimChange: (enabled: boolean) => void;
  vimOn: boolean;
}

/**
 * Vim mode and the line-number gutter are commands against a live view, not
 * props. The toolbar reads the view from the root context, so it must render
 * inside `CodeMirror.Root`.
 */
const OptionsToolbar = (props: OptionsToolbarProps): JSX.Element => {
  const { view } = useCodeMirror();

  const changeVim = (enabled: boolean): void => {
    const editorView = view();
    if (editorView) {
      setVim(editorView, enabled);
      props.onVimChange(enabled);
    }
  };

  const changeLineNumbers = (enabled: boolean): void => {
    const editorView = view();
    if (editorView) {
      setLineNumbers(editorView, enabled);
      props.onLineNumbersChange(enabled);
    }
  };

  return (
    <div
      aria-label="Editor options"
      class="flex gap-2 border-b border-border px-4 py-2"
      role="toolbar"
    >
      <ToggleButton onPressedChange={changeVim} pressed={props.vimOn}>
        Vim mode
      </ToggleButton>
      <ToggleButton
        onPressedChange={changeLineNumbers}
        pressed={props.lineNumbersOn}
      >
        Line numbers
      </ToggleButton>
    </div>
  );
};

/**
 * The full editing stack: Markdown highlighting, folding, history and the
 * optional Vim layer from `@rs/codemirror-config`, plus the org outline
 * commands from `@rs/codemirror-org-mode`.
 */
export const CodeMirrorMarkdownDemo = (): JSX.Element => {
  const [source, setSource] = createSignal(INITIAL_MARKDOWN);
  const [vimOn, setVimOn] = createSignal(false);
  const [lineNumbersOn, setLineNumbersOn] = createSignal(true);
  const extensions = [
    markdownEditorConfig({ lineNumbers: true, vimMode: false }),
    orgMode(),
  ];

  const characters = (): number => source().length;
  const lines = (): number => source().split(NEWLINE).length;

  return (
    <div class="flex max-w-full flex-col gap-3">
      <CodeMirror.Root
        ariaLabel="Markdown source"
        class={cn(ROOT_CLASS, "h-96")}
        extensions={extensions}
        onValueChange={(next) => {
          setSource(next);
        }}
        value={source()}
      >
        <OptionsToolbar
          lineNumbersOn={lineNumbersOn()}
          onLineNumbersChange={(enabled) => {
            setLineNumbersOn(enabled);
          }}
          onVimChange={(enabled) => {
            setVimOn(enabled);
          }}
          vimOn={vimOn()}
        />
        <div class={LABEL_CLASS}>Markdown source</div>
        <CodeMirror.Content class={CONTENT_CLASS} />
      </CodeMirror.Root>
      <p class="text-sm text-muted-foreground">
        {characters()} characters, {lines()} lines
      </p>
    </div>
  );
};

/** `readOnly` blocks edits but keeps the selection, folding and scrolling. */
export const CodeMirrorReadOnlyDemo = (): JSX.Element => {
  const extensions = markdownEditorConfig({
    lineNumbers: false,
    vimMode: false,
  });

  return (
    <CodeMirror.Root
      ariaLabel="Read-only Markdown"
      class={cn(ROOT_CLASS, "h-72")}
      extensions={extensions}
      onValueChange={() => {
        // A read-only editor reports no edits
      }}
      readOnly
      value={INITIAL_MARKDOWN}
    >
      <div class={LABEL_CLASS}>Read only</div>
      <CodeMirror.Content class={CONTENT_CLASS} />
    </CodeMirror.Root>
  );
};

/** The bare component: only the theme extension is installed. */
export const CodeMirrorPlainDemo = (): JSX.Element => {
  const [source, setSource] = createSignal(PLAIN_TEXT);

  return (
    <CodeMirror.Root
      ariaLabel="Plain text"
      class={cn(ROOT_CLASS, "h-48")}
      extensions={cssVariablesTheme}
      onValueChange={(next) => {
        setSource(next);
      }}
      value={source()}
    >
      <CodeMirror.Content class={CONTENT_CLASS} />
    </CodeMirror.Root>
  );
};

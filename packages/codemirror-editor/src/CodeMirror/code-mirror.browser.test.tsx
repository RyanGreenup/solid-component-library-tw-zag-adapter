import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { JSX } from "@solidjs/web";

import { lineNumbers } from "@codemirror/view";
import { markdownEditorConfig } from "@ryangreenup/codemirror-config";
import { orgMode } from "@ryangreenup/codemirror-org-mode";
import { render } from "@solidjs/web";
import { Errored, Show, createEffect, createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CodeMirror, useCodeMirror } from ".";

const disposers: (() => void)[] = [];
const configuredExtensions = [markdownEditorConfig(), orgMode()];

function mount(ui: () => JSX.Element): void {
  disposers.push(render(ui, document.body));
}

interface ViewProbeState {
  current: EditorView | undefined;
}

/** A plain holder rather than a signal, so the test body can read the view without tracking it. */
function viewProbeState(): ViewProbeState {
  return { current: undefined };
}

interface ViewProbeProps {
  state: ViewProbeState;
}

/** Mirrors the view out of the root, the way a real toolbar would read it, so tests can act on it. */
function ViewProbe(props: Readonly<ViewProbeProps>): JSX.Element {
  const { view } = useCodeMirror();
  createEffect(
    () => view(),
    (current) => {
      props.state.current = current;
    },
  );
  return <></>;
}

/** Calls `useCodeMirror` with no surrounding root, so rendering it throws. */
function UnrootedProbe(): JSX.Element {
  useCodeMirror();
  return <></>;
}

/** Shows the error a part throws while it renders. */
function Caught(props: Readonly<{ children: JSX.Element }>): JSX.Element {
  return (
    <Errored fallback={(error) => <p role="alert">{String(error())}</p>}>
      {props.children}
    </Errored>
  );
}

/** The text of the error that `Caught` shows, if it caught one. */
function caughtError(): string | null | undefined {
  return document.querySelector("[role=alert]")?.textContent;
}

/** Records edits the test does not assert on, so no callback has to be empty. */
let lastValue = "";

function recordValue(value: string): void {
  lastValue = value;
}

/** The editable element CodeMirror renders inside the mount point. */
function content(): HTMLElement | null {
  return document.querySelector(".cm-content");
}

describe("codeMirror compound component", () => {
  afterEach(() => {
    for (const dispose of disposers) {
      dispose();
    }
    disposers.length = 0;
    document.body.innerHTML = "";
    lastValue = "";
  });

  it("requires Content to be nested inside Root", { timeout: 10_000 }, () => {
    mount(() => (
      <Caught>
        <CodeMirror.Content />
      </Caught>
    ));

    expect(caughtError()).toMatch(/no provider/u);
  });

  it(
    "requires useCodeMirror to be called inside Root",
    { timeout: 10_000 },
    () => {
      mount(() => (
        <Caught>
          <UnrootedProbe />
        </Caught>
      ));

      expect(caughtError()).toMatch(/no provider/u);
    },
  );

  it(
    "exposes the mounted view to descendants of Root",
    { timeout: 10_000 },
    async () => {
      const probe = viewProbeState();

      mount(() => (
        <CodeMirror.Root onValueChange={recordValue} value="# Title">
          <ViewProbe state={probe} />
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(() => probe.current).toBeDefined();
      expect(probe.current?.state.doc.toString()).toBe("# Title");
      expect(probe.current?.dom.isConnected).toBe(true);
    },
  );

  it(
    "clears the view once the content unmounts",
    { timeout: 10_000 },
    async () => {
      const [mounted, setMounted] = createSignal(true);
      const probe = viewProbeState();

      mount(() => (
        <CodeMirror.Root onValueChange={recordValue} value="# Title">
          <ViewProbe state={probe} />
          <Show when={mounted()}>
            <CodeMirror.Content />
          </Show>
        </CodeMirror.Root>
      ));

      await expect.poll(() => probe.current).toBeDefined();

      const destroyed = probe.current;
      setMounted(false);

      await expect.poll(() => probe.current).toBeUndefined();
      expect(destroyed?.dom.isConnected).toBe(false);
    },
  );

  it(
    "blocks user edits while read-only and restores them after",
    { timeout: 10_000 },
    async () => {
      const [readOnly, setReadOnly] = createSignal(true);
      const probe = viewProbeState();

      mount(() => (
        <CodeMirror.Root
          onValueChange={recordValue}
          readOnly={readOnly()}
          value={"one\ntwo"}
        >
          <ViewProbe state={probe} />
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(() => probe.current).toBeDefined();
      expect(probe.current?.state.readOnly).toBe(true);
      expect(content()?.getAttribute("contenteditable")).not.toBe("true");

      setReadOnly(false);

      await expect.poll(() => probe.current?.state.readOnly).toBe(false);
      expect(content()?.getAttribute("contenteditable")).toBe("true");

      // Toggling read-only reconfigures a compartment, so the document survives it.
      expect(probe.current?.state.doc.toString()).toBe("one\ntwo");
      expect(lastValue).toBe("");
    },
  );

  it("reports the user's edits", { timeout: 10_000 }, async () => {
    const probe = viewProbeState();

    mount(() => (
      <CodeMirror.Root onValueChange={recordValue} value="one">
        <ViewProbe state={probe} />
        <CodeMirror.Content />
      </CodeMirror.Root>
    ));

    await expect.poll(() => probe.current).toBeDefined();

    probe.current?.dispatch({ changes: { from: 3, insert: " two" } });

    expect(lastValue).toBe("one two");
  });

  // An external change replaces only the range that differs, so a cursor outside it stays put.
  it(
    "keeps the selection across an external value change",
    { timeout: 10_000 },
    async () => {
      const [value, setValue] = createSignal("one\ntwo\nthree");
      const probe = viewProbeState();

      mount(() => (
        <CodeMirror.Root onValueChange={recordValue} value={value()}>
          <ViewProbe state={probe} />
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(() => probe.current).toBeDefined();

      // A cursor on the first line, well before the region the external change rewrites.
      const anchor = 2;
      probe.current?.dispatch({ selection: { anchor } });

      expect(probe.current?.state.selection.main.anchor).toBe(anchor);

      setValue("one\ntwo\nTHREE");

      await expect
        .poll(() => probe.current?.state.doc.toString())
        .toBe("one\ntwo\nTHREE");
      expect(probe.current?.state.selection.main.anchor).toBe(anchor);
    },
  );

  it(
    "forwards div attributes and refs through both compound parts",
    { timeout: 10_000 },
    async () => {
      let rootElement!: HTMLDivElement;
      let contentElement!: HTMLDivElement;

      mount(() => (
        <CodeMirror.Root
          class="root-class"
          data-testid="root"
          onValueChange={recordValue}
          ref={(element) => {
            rootElement = element;
          }}
          value="# Title"
        >
          <CodeMirror.Content
            class="content-class"
            data-testid="content"
            ref={(element) => {
              contentElement = element;
            }}
          />
        </CodeMirror.Root>
      ));

      await expect
        .poll(() => contentElement.querySelector(".cm-content"))
        .not.toBeNull();
      expect(rootElement.className).toBe("root-class");
      expect(rootElement.dataset["part"]).toBe("root");
      expect(contentElement.className).toBe("content-class");
      expect(contentElement.dataset["part"]).toBe("content");
    },
  );

  it(
    "syncs external values without emitting them back",
    { timeout: 10_000 },
    async () => {
      const [value, setValue] = createSignal("# First");
      let changes = 0;

      mount(() => (
        <CodeMirror.Root
          onValueChange={() => {
            changes += 1;
          }}
          value={value()}
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(() => content()?.textContent).toContain("First");

      setValue("# Replaced externally");

      await expect
        .poll(() => content()?.textContent)
        .toContain("Replaced externally");
      expect(changes).toBe(0);
    },
  );

  it(
    "is bare by default and reactively reconfigures caller extensions",
    { timeout: 10_000 },
    async () => {
      const [extensions, setExtensions] = createSignal<Extension>([]);
      let changes = 0;

      mount(() => (
        <CodeMirror.Root
          extensions={extensions()}
          onValueChange={() => {
            changes += 1;
          }}
          value={"one\ntwo"}
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(content).not.toBeNull();
      expect(document.querySelector(".cm-lineNumbers")).toBeNull();

      setExtensions(lineNumbers());

      await expect
        .poll(() => document.querySelector(".cm-lineNumbers"))
        .not.toBeNull();

      setExtensions([]);

      await expect
        .poll(() => document.querySelector(".cm-lineNumbers"))
        .toBeNull();

      // Reconfiguration keeps the existing view and document rather than rebuilding.
      expect(content()?.textContent).toContain("one");
      expect(content()?.textContent).toContain("two");
      expect(changes).toBe(0);
    },
  );

  it(
    "labels the editable content with a default when none is given",
    { timeout: 10_000 },
    async () => {
      mount(() => (
        <CodeMirror.Root onValueChange={recordValue} value="">
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(content).not.toBeNull();
      expect(content()?.getAttribute("aria-label")).toBe("Code editor");
    },
  );

  it(
    "reactively labels the editable content",
    { timeout: 10_000 },
    async () => {
      const [label, setLabel] = createSignal("Markdown source");

      mount(() => (
        <CodeMirror.Root
          ariaLabel={label()}
          onValueChange={recordValue}
          value=""
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect
        .poll(() => content()?.getAttribute("aria-label"))
        .toBe("Markdown source");

      setLabel("MDX source");

      await expect
        .poll(() => content()?.getAttribute("aria-label"))
        .toBe("MDX source");
    },
  );

  it(
    "composes Markdown highlighting and org structural keybindings",
    { timeout: 10_000 },
    async () => {
      mount(() => (
        <CodeMirror.Root
          extensions={configuredExtensions}
          onValueChange={recordValue}
          value={"# Heading\n\n**strong** and *emphasis*\n"}
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      // The parser works in time slices, so the later line can be highlighted after the first.
      await vi.waitFor(() => {
        expect(document.querySelector(".tok-heading")).not.toBeNull();
        expect(document.querySelector(".tok-strong")).not.toBeNull();
      });
      const demote = new KeyboardEvent("keydown", {
        altKey: true,
        bubbles: true,
        key: "ArrowRight",
      });
      content()?.dispatchEvent(demote);

      await expect.poll(() => lastValue).toContain("## Heading");
    },
  );

  it(
    "composes org outline cycling with the general fold configuration",
    { timeout: 10_000 },
    async () => {
      mount(() => (
        <CodeMirror.Root
          extensions={configuredExtensions}
          onValueChange={recordValue}
          value={"# Leaf\n\nonly text body\n"}
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(content).not.toBeNull();

      content()?.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }),
      );

      await expect
        .poll(() => document.querySelector(".cm-foldPlaceholder"))
        .not.toBeNull();
    },
  );

  it(
    "lets the general configuration disable Vim after touch input",
    { timeout: 10_000 },
    async () => {
      let vimMode = true;
      const extensions = markdownEditorConfig({
        onVimModeChange: (enabled) => {
          vimMode = enabled;
        },
      });

      mount(() => (
        <CodeMirror.Root
          extensions={extensions}
          onValueChange={recordValue}
          value=""
        >
          <CodeMirror.Content />
        </CodeMirror.Root>
      ));

      await expect.poll(content).not.toBeNull();

      const touch = new Event("touchstart", { bubbles: true });
      Object.defineProperty(touch, "touches", {
        value: [{ clientX: 0, clientY: 0 }],
      });
      Object.defineProperty(touch, "targetTouches", {
        value: [{ clientX: 0, clientY: 0 }],
      });
      content()?.dispatchEvent(touch);

      await expect.poll(() => vimMode).toBe(false);
    },
  );
});

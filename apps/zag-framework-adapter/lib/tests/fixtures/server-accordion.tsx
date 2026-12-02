import type { JSX } from "@solidjs/web";

import {
  action,
  affects,
  createMemo,
  createOptimistic,
  createSignal,
  isPending,
  Loading,
  onSettled,
  refresh,
} from "solid-js";

import { Accordion } from "./accordion.js";

interface Panel {
  body: string;
  id: string;
  title: string;
}

/** Where the open panels are stored. The tests answer every call by hand. */
interface PanelServer {
  load: () => Promise<string[]>;
  save: (next: string[]) => Promise<void>;
}

/** What a parent can do to a mounted `ServerAccordion`. */
interface ServerAccordionControls {
  /** Re-read the server, showing "Refreshing..." until it answers. */
  reload: () => void;
}

interface ServerAccordionProps {
  /** Receives the controls once, after the accordion first settles. */
  controls?: ((controls: ServerAccordionControls) => void) | undefined;
  server: PanelServer;
}

const PANELS: readonly Panel[] = [
  { body: "Open state lives on the server.", id: "what", title: "Saved panel" },
  { body: "Opening this saves it.", id: "other", title: "Another panel" },
  { body: "The server rejects this.", id: "forbidden", title: "Locked panel" },
];

/**
 * Whether two lists hold the same items in the same order. A refetch returns
 * a new array, and the same panels in a new array are the same answer.
 *
 * @param left - One list.
 * @param right - The other.
 * @returns True when they match item for item.
 */
const sameItems = (left: string[], right: string[]): boolean =>
  left.length === right.length &&
  left.every((item, index) => item === right[index]);

/**
 * An accordion whose open panel is server state: read asynchronously, written
 * through an action. The optimistic write shows a click at once and reverts
 * by itself if the save fails.
 *
 * @param props - The server, and where to hand the controls.
 * @returns The accordion inside a loading boundary, with a status line.
 */
const ServerAccordion = (props: ServerAccordionProps): JSX.Element => {
  const [open, setOpen] = createOptimistic(() => props.server.load(), {
    equals: sameItems,
  });
  const [saving, setSaving] = createOptimistic(false);
  const [error, setError] = createSignal("");
  const save = action(function* save(next: string[]) {
    setOpen(next);
    setSaving(true);
    try {
      yield props.server.save(next);
      setError("");
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : String(error_));
    }
    // oxlint-disable-next-line typescript/no-floating-promises -- the re-read lands through <Loading>; the action does not wait for it
    refresh(open);
  });

  onSettled(() => {
    props.controls?.({
      reload: () => {
        // Declared, so the reload reads as pending while it runs.
        affects(open);
        // oxlint-disable-next-line typescript/no-floating-promises -- the re-read shows as pending; nothing waits for it
        refresh(open);
      },
    });
  });

  const status = (): string => {
    if (saving()) {
      return "Saving...";
    }
    if (isPending(() => open())) {
      return "Refreshing...";
    }
    return error() || "Saved";
  };

  return (
    <Loading fallback={<p>Loading panels...</p>}>
      <output>{status()}</output>
      <Accordion
        items={PANELS}
        itemTitle={(panel) => panel.title}
        itemValue={(panel) => panel.id}
        onValueChange={save}
        value={open()}
      >
        {(panel) => <p>{panel.body}</p>}
      </Accordion>
    </Loading>
  );
};

const DEFAULT_PANELS: readonly Panel[] = [
  { body: "Closed by default.", id: "what", title: "First default" },
  { body: "Open by default.", id: "other", title: "Second default" },
];

interface DefaultsAccordionProps {
  /** Loads which panels are open. */
  load: () => Promise<string[]>;
}

/**
 * An accordion controlled by read-only server state: a plain async memo.
 *
 * @param props - The loader.
 * @returns The accordion inside a loading boundary.
 */
const DefaultsAccordion = (props: DefaultsAccordionProps): JSX.Element => {
  const defaults = createMemo(() => props.load());
  return (
    <Loading fallback={<p>Loading defaults...</p>}>
      <Accordion
        items={DEFAULT_PANELS}
        itemTitle={(panel) => panel.title}
        itemValue={(panel) => panel.id}
        value={defaults()}
      >
        {(panel) => <p>{panel.body}</p>}
      </Accordion>
    </Loading>
  );
};

export { DefaultsAccordion, ServerAccordion };
export type { PanelServer, ServerAccordionControls };

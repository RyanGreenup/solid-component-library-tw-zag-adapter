import type { FlameFrame, FlameUnit } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import { foldedToFrame } from "@ryangreenup/echarts";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@ryangreenup/zag-framework-adapter-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  createListCollection,
} from "@ryangreenup/zag-framework-adapter-select";
import { Textarea } from "@ryangreenup/zag-framework-adapter-textarea";
import { For, createSignal } from "solid-js";

/** Props for `FoldedStacksDialog`. */
interface FoldedStacksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the profile built from the pasted stacks. */
  onLoad: (frame: FlameFrame) => void;
  /** Stacks the baseline box starts with, as an example of the format. */
  defaultBaseline?: string | undefined;
}

const UNITS = createListCollection<{ label: string; value: FlameUnit }>({
  items: [
    { label: "Count", value: "short" },
    { label: "Nanoseconds", value: "ns" },
    { label: "Bytes", value: "bytes" },
  ],
});

const STACKS_FONT = "font-mono text-xs";

/**
 * Picks the unit of the pasted values.
 *
 * @param props - The unit and the change handler.
 * @returns The select.
 */
const UnitSelect = (props: {
  value: FlameUnit;
  onChange: (unit: FlameUnit) => void;
}): JSX.Element => (
  <Select
    collection={UNITS}
    value={[props.value]}
    onValueChange={(details) => {
      props.onChange(details.items[0]?.value ?? "short");
    }}
  >
    <SelectTrigger aria-label="Unit" class="w-40">
      <SelectValue placeholder="Unit" />
    </SelectTrigger>
    <SelectContent>
      <For each={UNITS.items}>
        {(option) => <SelectItem item={option}>{option.label}</SelectItem>}
      </For>
    </SelectContent>
  </Select>
);

/**
 * A dialog that builds a profile from pasted folded stacks: a baseline, and
 * an optional comparison that makes the profile a diff. A line that cannot
 * be parsed is reported in the dialog, which then stays open.
 *
 * @param props - The open state and the load handler.
 * @returns The dialog.
 */
const FoldedStacksDialog = (props: FoldedStacksDialogProps): JSX.Element => {
  const [baseline, setBaseline] = createSignal(
    () => props.defaultBaseline ?? "",
  );
  const [comparison, setComparison] = createSignal("");
  const [unit, setUnit] = createSignal<FlameUnit>("short");
  const [message, setMessage] = createSignal("");
  const load = (): void => {
    try {
      props.onLoad(
        foldedToFrame({
          baseline: baseline(),
          comparison: comparison(),
          unit: unit(),
        }),
      );
      setMessage("");
      props.onOpenChange(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <Dialog
      open={props.open}
      onOpenChange={(details) => {
        props.onOpenChange(details.open);
      }}
    >
      <DialogContent size="2xl">
        <DialogHeader
          description="One stack per line, frames separated by ; then a space and the value, for example: main;handle;db.query 42"
          title="Load folded stacks"
        />
        <DialogBody class="flex flex-col gap-2">
          <Textarea
            aria-label="Baseline stacks"
            class={`${STACKS_FONT} h-40`}
            placeholder="Baseline (required)"
            value={baseline()}
            onInput={(event) => {
              setBaseline(event.currentTarget.value);
            }}
          />
          <Textarea
            aria-label="Comparison stacks"
            class={`${STACKS_FONT} h-24`}
            placeholder="Comparison (optional, makes a diff profile)"
            value={comparison()}
            onInput={(event) => {
              setComparison(event.currentTarget.value);
            }}
          />
        </DialogBody>
        <DialogFooter class="items-center">
          <p class="me-auto text-sm text-destructive" role="alert">
            {message()}
          </p>
          <UnitSelect
            value={unit()}
            onChange={(next) => {
              setUnit(next);
            }}
          />
          <Button
            variant="outline"
            onClick={() => {
              props.onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button onClick={load}>Load</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export { FoldedStacksDialog };
export type { FoldedStacksDialogProps };

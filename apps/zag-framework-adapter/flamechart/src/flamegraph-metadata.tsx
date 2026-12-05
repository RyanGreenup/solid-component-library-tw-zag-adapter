import type { JSX } from "@solidjs/web";

import ChevronRightIcon from "@lucide/solid/icons/chevron-right";
import EyeIcon from "@lucide/solid/icons/eye";
import SandwichIcon from "@lucide/solid/icons/sandwich";
import XIcon from "@lucide/solid/icons/x";
import {
  formatValue,
  getProfilePercentage,
  valueText,
} from "@ryangreenup/echarts";
import { Badge } from "@ryangreenup/zag-framework-adapter-badge";
import { Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";

interface PillProps {
  /** The full symbol, shown on hover. */
  title: string;
  /** The label of the button that removes the pill. */
  removeLabel: string;
  onRemove: () => void;
  children: JSX.Element;
}

/**
 * A step of the trail from the profile to the current view, with a button
 * that undoes it.
 *
 * @param props - The symbol, the content and the remove handler.
 * @returns The pill, after a chevron.
 */
const Pill = (props: PillProps): JSX.Element => (
  <>
    <ChevronRightIcon aria-hidden="true" class="size-3" />
    <Badge class="gap-1" title={props.title} variant="secondary">
      {props.children}
      <button
        aria-label={props.removeLabel}
        class="rounded-sm hover:text-foreground"
        title={props.removeLabel}
        type="button"
        onClick={() => {
          props.onRemove();
        }}
      >
        <XIcon aria-hidden="true" class="size-3" />
      </button>
    </Badge>
  </>
);

/**
 * What the pane shows: the total of the view, then the sandwiched symbol
 * and the focused bar when there are any, each as a share of the step
 * before it.
 *
 * @param props - The flame graph state.
 * @returns The trail of pills.
 */
const FlamegraphMetadata = (props: { state: FlamegraphState }): JSX.Element => {
  const trees = (): ReturnType<FlamegraphState["pane"]["trees"]> =>
    props.state.pane.trees();
  const total = (): string => {
    const data = props.state.data();
    const value = valueText(data.display(trees().totalViewTicks));
    const samples = valueText(formatValue(trees().totalViewTicks));
    return `${value} | ${samples} samples (${data.getUnitTitle()})`;
  };
  return (
    <div
      class="flex flex-wrap items-center gap-1 text-muted-foreground"
      data-slot="flamegraph-metadata"
    >
      <Badge variant="secondary">{total()}</Badge>
      <Show when={props.state.sandwichItem()}>
        {(symbol) => (
          <Pill
            removeLabel="Remove sandwich view"
            title={symbol()}
            onRemove={() => {
              props.state.setSandwichItem(undefined);
            }}
          >
            <SandwichIcon aria-hidden="true" class="size-3" />
            {getProfilePercentage(
              trees().totalViewTicks,
              trees().totalProfileTicks,
            )}
            % of total
          </Pill>
        )}
      </Show>
      <Show when={props.state.pane.focused()}>
        {(focused) => (
          <Pill
            removeLabel="Remove focus"
            title={focused().label}
            onRemove={props.state.pane.resetFocus}
          >
            <EyeIcon aria-hidden="true" class="size-3" />
            {getProfilePercentage(focused().item.value, trees().totalViewTicks)}
            % of total
          </Pill>
        )}
      </Show>
    </div>
  );
};

export { FlamegraphMetadata };

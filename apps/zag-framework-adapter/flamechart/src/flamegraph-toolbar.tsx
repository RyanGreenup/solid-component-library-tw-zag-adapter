import type { SymbolLabel, TextAlign } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import TextAlignEndIcon from "@lucide/solid/icons/text-align-end";
import TextAlignStartIcon from "@lucide/solid/icons/text-align-start";
import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "@ryangreenup/zag-framework-adapter-segment-group";
import { Separator } from "@ryangreenup/zag-framework-adapter-separator";
import { Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";

import { ColorLegend, ColorSchemeSelect } from "./color-scheme-select";
import { GroupControls } from "./group-controls";

interface FlamegraphToolbarProps {
  state: FlamegraphState;
  /** Called when the text alignment changes. */
  onTextAlignSelected?: ((align: TextAlign) => void) | undefined;
  /** Whether grouping is turned off for the whole flame graph. */
  isCollapsingDisabled: boolean;
}

const toTextAlign = (value: string | null): TextAlign =>
  value === "right" ? "right" : "left";

const toSymbolLabel = (value: string | null): SymbolLabel =>
  value === "name" ? "name" : "full";

/**
 * The controls of one flame graph pane: color scheme, groups, text
 * alignment and how much of a symbol to show.
 *
 * @param props - The flame graph state.
 * @returns The toolbar.
 */
const FlamegraphToolbar = (props: FlamegraphToolbarProps): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  return (
    <div
      class="flex flex-wrap items-center gap-2"
      data-slot="flamegraph-toolbar"
    >
      <ColorLegend scheme={pane().colorScheme()} />
      <ColorSchemeSelect
        isDiff={props.state.data().isDiffFlamegraph()}
        value={pane().colorScheme()}
        onChange={pane().setColorScheme}
      />
      <Show when={!props.isCollapsingDisabled}>
        <Separator class="h-5 self-center" orientation="vertical" />
        <GroupControls state={props.state} />
      </Show>
      <Separator class="h-5 self-center" orientation="vertical" />
      <SegmentGroup
        aria-label="Text alignment"
        class="w-fit rounded-lg p-1"
        value={pane().textAlign()}
        onValueChange={(details) => {
          const align = toTextAlign(details.value);
          pane().setTextAlign(align);
          props.onTextAlignSelected?.(align);
        }}
      >
        <SegmentGroupItem
          aria-label="Align text left"
          class="px-2 py-1"
          value="left"
        >
          <TextAlignStartIcon aria-hidden="true" class="size-4" />
        </SegmentGroupItem>
        <SegmentGroupItem
          aria-label="Align text right"
          class="px-2 py-1"
          value="right"
        >
          <TextAlignEndIcon aria-hidden="true" class="size-4" />
        </SegmentGroupItem>
      </SegmentGroup>
      <SegmentGroup
        aria-label="Symbol label"
        class="w-fit rounded-lg p-1"
        value={pane().symbolLabel()}
        onValueChange={(details) => {
          pane().setSymbolLabel(toSymbolLabel(details.value));
        }}
      >
        <SegmentGroupItem class="px-2 py-1 text-sm" value="full">
          <SegmentGroupItemText>Full</SegmentGroupItemText>
        </SegmentGroupItem>
        <SegmentGroupItem class="px-2 py-1 text-sm" value="name">
          <SegmentGroupItemText>Name</SegmentGroupItemText>
        </SegmentGroupItem>
      </SegmentGroup>
    </div>
  );
};

export { FlamegraphToolbar };

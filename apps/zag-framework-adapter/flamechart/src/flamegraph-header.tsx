import type { JSX } from "@solidjs/web";

import RotateCcwIcon from "@lucide/solid/icons/rotate-ccw";
import SearchIcon from "@lucide/solid/icons/search";
import XIcon from "@lucide/solid/icons/x";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@ryangreenup/zag-framework-adapter-input-group";
import {
  SegmentGroup,
  SegmentGroupItem,
  SegmentGroupItemText,
} from "@ryangreenup/zag-framework-adapter-segment-group";
import { For } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { PaneView } from "./types";

interface FlamegraphHeaderProps {
  state: FlamegraphState;
  /** Rendered before the search. */
  extra?: JSX.Element;
  isSticky: boolean;
}

const VIEWS: readonly { label: string; value: PaneView }[] = [
  { label: "Top Table", value: "table" },
  { label: "Flame Graph", value: "flame" },
  { label: "Both", value: "both" },
];

const toPaneView = (value: string | null): PaneView =>
  VIEWS.find((view) => view.value === value)?.value ?? "both";

/**
 * The header of a flame graph: the search, the reset button and the switch
 * between the table, the graph and both.
 *
 * @param props - The flame graph state and the caller's extra elements.
 * @returns The header.
 */
const FlamegraphHeader = (props: FlamegraphHeaderProps): JSX.Element => (
  <div
    class={[
      "flex flex-wrap items-center gap-2",
      props.isSticky && "sticky top-0 z-10 bg-background py-2",
    ]}
    data-slot="flamegraph-header"
  >
    {props.extra}
    <InputGroup class="min-w-52 flex-1 basis-72">
      <InputGroupAddon>
        <SearchIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Search"
        autocomplete="off"
        placeholder="Search. Regex or fuzzy, comma separates terms"
        spellcheck={false}
        type="search"
        value={props.state.searchText()}
        onInput={(event) => {
          props.state.typeSearch(event.currentTarget.value);
        }}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label="Clear search"
          disabled={props.state.searchText() === ""}
          size="icon-xs"
          onClick={() => {
            props.state.setSearch("");
          }}
        >
          <XIcon aria-hidden="true" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
    <Button
      disabled={!props.state.canReset()}
      title="Reset focus, sandwich and search"
      variant="outline"
      onClick={() => {
        props.state.reset();
      }}
    >
      <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
      Reset view
    </Button>
    <SegmentGroup
      aria-label="View"
      class="w-fit rounded-lg p-1"
      value={props.state.paneView()}
      onValueChange={(details) => {
        props.state.setPaneView(toPaneView(details.value));
      }}
    >
      <For each={VIEWS}>
        {(view) => (
          <SegmentGroupItem class="px-3 py-1 text-sm" value={view.value}>
            <SegmentGroupItemText>{view.label}</SegmentGroupItemText>
          </SegmentGroupItem>
        )}
      </For>
    </SegmentGroup>
  </div>
);

export { FlamegraphHeader };

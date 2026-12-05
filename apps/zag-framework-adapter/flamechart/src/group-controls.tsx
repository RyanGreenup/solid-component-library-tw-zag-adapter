import type { JSX } from "@solidjs/web";

import ChevronsDownUpIcon from "@lucide/solid/icons/chevrons-down-up";
import ChevronsUpDownIcon from "@lucide/solid/icons/chevrons-up-down";
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Checkbox,
  CheckboxLabel,
} from "@ryangreenup/zag-framework-adapter-checkbox";

import type { FlamegraphState } from "./create-flamegraph-state";

/**
 * The controls of the collapsible groups: expand all, collapse all, and
 * whether to group at all.
 *
 * @param props - The flame graph state.
 * @returns The controls.
 */
const GroupControls = (props: { state: FlamegraphState }): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  // Collapsing is not supported in the sandwich view
  const canGroup = (): boolean =>
    pane().isCollapsing() &&
    props.state.sandwichItem() === undefined &&
    pane().collapsedMap().size() > 0;
  return (
    <>
      <Button
        aria-label="Expand all groups"
        disabled={!canGroup()}
        size="icon-sm"
        title="Expand all groups"
        variant="outline"
        onClick={() => {
          pane().setCollapsedMap(
            pane().collapsedMap().setAllCollapsedStatus(false),
          );
        }}
      >
        <ChevronsUpDownIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label="Collapse all groups"
        disabled={!canGroup()}
        size="icon-sm"
        title="Collapse all groups"
        variant="outline"
        onClick={() => {
          pane().setCollapsedMap(
            pane().collapsedMap().setAllCollapsedStatus(true),
          );
        }}
      >
        <ChevronsDownUpIcon aria-hidden="true" />
      </Button>
      <Checkbox
        checked={pane().isCollapsing()}
        onCheckedChange={(details) => {
          pane().setCollapsing(details.checked === true);
        }}
      >
        <CheckboxLabel title="Group a parent with its only child when the child has more than 99% of its value">
          Group similar
        </CheckboxLabel>
      </Checkbox>
    </>
  );
};

export { GroupControls };

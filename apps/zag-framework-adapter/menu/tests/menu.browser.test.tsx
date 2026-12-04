/**
 * The menu in Chromium, ported from nov-14's `ui-menu` and `ui-context-menu`
 * tests: selecting an action, controlled checkbox and radio items, submenus
 * in both directions, the arrow, the right-click trigger, and opening at a
 * point.
 */
import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, untrack } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Point } from "../src/index.js";

import {
  Menu,
  MenuArrow,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/**
 * The horizontal centre of an element.
 *
 * @param element - The element.
 * @returns Its centre, in viewport pixels.
 */
const centre = (element: Element): number => {
  const rect = element.getBoundingClientRect();
  return rect.left + rect.width / 2;
};

/**
 * The mounted menu arrow.
 *
 * @returns The arrow. Throws if it is not mounted.
 */
const menuArrow = (): Element => {
  const arrow = document.querySelector('[data-slot="menu-arrow"]');
  if (arrow === null) {
    throw new Error("The menu arrow is not mounted");
  }
  return arrow;
};

/**
 * A menu with a "Share" submenu holding "Copy link".
 *
 * @param props - The reading direction, and whether both start open.
 * @returns The menu.
 */
const ShareMenu = (props: {
  defaultOpen?: boolean;
  dir?: "ltr" | "rtl";
}): JSX.Element => (
  <Menu defaultOpen={props.defaultOpen} dir={props.dir}>
    <MenuTrigger>Actions</MenuTrigger>
    <MenuContent>
      <MenuSub defaultOpen={props.defaultOpen}>
        <MenuSubTrigger>Share</MenuSubTrigger>
        <MenuSubContent>
          <MenuItem value="link">Copy link</MenuItem>
        </MenuSubContent>
      </MenuSub>
    </MenuContent>
  </Menu>
);

/**
 * Highlight the first item of the open menu, then press the key that opens
 * its submenu, and wait for the submenu's item.
 *
 * @param key - The arrow key that points forward in the menu's direction.
 */
const openSubmenuWith = async (key: string): Promise<void> => {
  const trigger = await screen.findByRole("menuitem", { name: "Share" });
  const content = screen.getByRole("menu");
  content.focus();
  fireEvent.keyDown(content, { key: "Home" });
  await vi.waitFor(() => {
    expect(Object.hasOwn(trigger.dataset, "highlighted")).toBe(true);
  });
  fireEvent.keyDown(content, { key });
  await vi.waitFor(() => {
    expect(screen.getByRole("menuitem", { name: "Copy link" })).toBeDefined();
  });
};

/**
 * A plain area that opens the menu where it is clicked, as a chart would.
 *
 * @returns The area and its menu.
 */
const ClickArea = (): JSX.Element => {
  const [open, setOpen] = createSignal(false);
  const [point, setPoint] = createSignal<Point | undefined>();
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a stand-in for a chart canvas */}
      <div
        data-testid="area"
        onClick={(event) => {
          setPoint({ x: event.clientX, y: event.clientY });
          setOpen(true);
        }}
        style={{ height: "300px", width: "400px" }}
      />
      <Menu
        anchorPoint={point()}
        aria-label="Frame actions"
        onOpenChange={(details) => {
          setOpen(details.open);
        }}
        open={open()}
      >
        <MenuContent>
          <MenuItem value="focus">Focus on frame</MenuItem>
          <MenuItem value="copy">Copy name</MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
};

describe("menu", () => {
  afterEach(cleanup);

  it("opens lazy content, keeps the trigger association and selects an action", async () => {
    const onSelect = vi.fn<(...args: unknown[]) => void>();
    render(() => (
      <Menu onSelect={onSelect}>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuGroup heading="Document">
            <MenuItem value="save">Save</MenuItem>
          </MenuGroup>
        </MenuContent>
      </Menu>
    ));
    const trigger = screen.getByRole("button", { name: "Actions" });

    expect({
      controls: trigger.hasAttribute("aria-controls"),
      menus: screen.queryAllByRole("menu").length,
    }).toStrictEqual({ controls: false, menus: 0 });

    trigger.click();
    await vi.waitFor(() => {
      expect(trigger.getAttribute("aria-controls")).toBe(
        screen.getByRole("menu").id,
      );
    });

    expect(screen.getByRole("group", { name: "Document" })).toBeDefined();

    screen.getByRole("menuitem", { name: "Save" }).click();
    await vi.waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ value: "save" }),
      );
      expect(screen.queryByRole("menu")).toBeNull();
    });
  });

  it("calls an item's own onSelect", async () => {
    const onSelect = vi.fn<() => void>();
    render(() => (
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={onSelect} value="save">
            Save
          </MenuItem>
        </MenuContent>
      </Menu>
    ));
    const item = await screen.findByRole("menuitem", { name: "Save" });
    item.click();
    await vi.waitFor(() => {
      expect(onSelect).toHaveBeenCalledOnce();
    });
  });

  it("updates controlled checkbox state without closing", async () => {
    const [checked, setChecked] = createSignal(false);
    render(() => (
      <Menu>
        <MenuTrigger>View</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem
            checked={checked()}
            closeOnSelect={false}
            onCheckedChange={(next) => {
              setChecked(next);
            }}
            value="grid"
          >
            Grid
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>
    ));
    screen.getByRole("button", { name: "View" }).click();
    const item = await screen.findByRole("menuitemcheckbox", { name: "Grid" });
    item.click();
    await vi.waitFor(() => {
      expect(untrack(checked)).toBe(true);
      expect(item.getAttribute("aria-checked")).toBe("true");
      expect(screen.queryByRole("menu")).not.toBeNull();
    });
  });

  it("changes a controlled radio group", async () => {
    const [value, setValue] = createSignal("name");
    render(() => (
      <Menu>
        <MenuTrigger>Sort</MenuTrigger>
        <MenuContent>
          <MenuRadioGroup
            heading="Sort by"
            onValueChange={(details) => {
              setValue(details.value);
            }}
            value={value()}
          >
            <MenuRadioItem value="name">Name</MenuRadioItem>
            <MenuRadioItem value="date">Date</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    ));
    screen.getByRole("button", { name: "Sort" }).click();
    const name = await screen.findByRole("menuitemradio", { name: "Name" });

    expect(name.getAttribute("aria-checked")).toBe("true");

    screen.getByRole("menuitemradio", { name: "Date" }).click();
    await vi.waitFor(() => {
      expect(untrack(value)).toBe("date");
    });
  });

  it("opens an LTR submenu with ArrowRight and closes all on Escape", async () => {
    render(() => <ShareMenu />);
    screen.getByRole("button", { name: "Actions" }).click();
    await openSubmenuWith("ArrowRight");
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Copy link" }), {
      key: "Escape",
    });
    await vi.waitFor(() => {
      expect(screen.queryByRole("menuitem", { name: "Copy link" })).toBeNull();
    });
  });

  it("passes dir=rtl to submenus, which open with ArrowLeft", async () => {
    render(() => <ShareMenu dir="rtl" />);
    screen.getByRole("button", { name: "Actions" }).click();
    await screen.findByRole("menuitem", { name: "Share" });

    expect(screen.getByRole("menu").getAttribute("dir")).toBe("rtl");

    await openSubmenuWith("ArrowLeft");

    expect(
      screen.getAllByRole("menu").map((menu) => menu.getAttribute("dir")),
    ).toStrictEqual(["rtl", "rtl"]);
  });

  it.each(["ltr", "rtl"] as const)(
    "sets dir=%s on a menu and its open submenu",
    async (dir) => {
      render(() => <ShareMenu defaultOpen dir={dir} />);
      await screen.findByRole("menuitem", { name: "Copy link" });

      expect(
        screen.getAllByRole("menu").map((menu) => menu.getAttribute("dir")),
      ).toStrictEqual([dir, dir]);
    },
  );

  it("lets the machine place the arrow against the trigger", async () => {
    render(() => (
      <div style={{ padding: "0 200px" }}>
        <Menu defaultOpen positioning={{ placement: "bottom" }}>
          <MenuTrigger style={{ width: "80px" }}>Actions</MenuTrigger>
          <MenuContent style={{ width: "240px" }}>
            <MenuArrow />
            <MenuItem value="save">Save</MenuItem>
          </MenuContent>
        </Menu>
      </div>
    ));
    await screen.findByRole("menu");
    const trigger = screen.getByRole("button", { name: "Actions" });
    const offset = (): number => centre(menuArrow()) - centre(trigger);
    await vi.waitFor(() => {
      expect(Math.abs(offset())).toBeLessThan(2);
    });
  });
});

describe("context trigger", () => {
  afterEach(cleanup);

  it("does not submit a form on ordinary click and opens on context menu", async () => {
    const submit = vi.fn<(event: SubmitEvent) => void>((event): void => {
      event.preventDefault();
    });
    render(() => (
      <form onSubmit={submit}>
        <Menu>
          <MenuContextTrigger>Document</MenuContextTrigger>
          <MenuContent>
            <MenuGroup heading="Actions">
              <MenuItem value="rename">Rename</MenuItem>
            </MenuGroup>
          </MenuContent>
        </Menu>
      </form>
    ));
    const trigger = screen.getByRole("button", { name: "Document" });
    trigger.click();

    expect({
      submitted: submit.mock.calls.length,
      type: trigger.getAttribute("type"),
    }).toStrictEqual({ submitted: 0, type: "button" });

    fireEvent.contextMenu(trigger, { clientX: 24, clientY: 24 });
    await vi.waitFor(() => {
      expect(screen.getByRole("menuitem", { name: "Rename" })).toBeDefined();
    });
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("menu")).toBeNull();
    });
  });

  it("toggles a controlled checkbox while preserving disabled actions", async () => {
    const [checked, setChecked] = createSignal(false);
    const select = vi.fn<(...args: unknown[]) => void>();
    render(() => (
      <Menu onSelect={select}>
        <MenuContextTrigger>Document</MenuContextTrigger>
        <MenuContent>
          <MenuItem disabled value="remove" variant="destructive">
            Remove
          </MenuItem>
          <MenuCheckboxItem
            checked={checked()}
            closeOnSelect={false}
            onCheckedChange={(next) => {
              setChecked(next);
            }}
            value="pin"
          >
            Pinned
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>
    ));
    fireEvent.contextMenu(screen.getByRole("button", { name: "Document" }));
    const disabled = await screen.findByRole("menuitem", { name: "Remove" });
    disabled.click();

    expect({
      selected: select.mock.calls.length,
      variant: disabled.dataset["variant"],
    }).toStrictEqual({ selected: 0, variant: "destructive" });

    screen.getByRole("menuitemcheckbox", { name: "Pinned" }).click();
    await vi.waitFor(() => {
      expect(untrack(checked)).toBe(true);
    });
  });

  it("opens the box at the pointer", async () => {
    render(() => (
      <Menu>
        <MenuContextTrigger style={{ height: "200px", width: "300px" }}>
          Document
        </MenuContextTrigger>
        <MenuContent>
          <MenuItem value="rename">Rename</MenuItem>
        </MenuContent>
      </Menu>
    ));
    fireEvent.contextMenu(screen.getByRole("button", { name: "Document" }), {
      clientX: 120,
      clientY: 80,
    });
    await vi.waitFor(() => {
      const box = screen.getByRole("menu").getBoundingClientRect();

      // The machine nudges the box a few pixels toward the start edge.
      expect({
        nearX: Math.abs(box.left - 120) <= 4,
        top: Math.round(box.top),
      }).toStrictEqual({ nearX: true, top: 80 + 8 });
    });
  });
});

describe("open at a point", () => {
  afterEach(cleanup);

  it("opens beside the clicked point with no trigger, then closes on select", async () => {
    render(() => <ClickArea />);
    fireEvent.click(screen.getByTestId("area"), { clientX: 150, clientY: 60 });
    const menu = await screen.findByRole("menu", { name: "Frame actions" });
    await vi.waitFor(() => {
      const box = menu.getBoundingClientRect();

      expect({
        items: screen.getAllByRole("menuitem").map((item) => item.textContent),
        nearX: Math.abs(box.left - 150) <= 4,
        top: Math.round(box.top),
      }).toStrictEqual({
        items: ["Focus on frame", "Copy name"],
        nearX: true,
        top: 60 + 8,
      });
    });
    screen.getByRole("menuitem", { name: "Copy name" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("menu")).toBeNull();
    });
  });
});

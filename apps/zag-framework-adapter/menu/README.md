# zag-framework-adapter-menu

A menu for Solid 2, as parts: actions, checkbox and radio items, groups and
submenus, opened from a button, by a right-click, or at any point you give it.
It is `@zag-js/menu` run through `createZag`, with `createPresence` keeping the
box mounted while it animates out. Both come from
`@ryangreenup/zag-framework-adapter-lib`. The parts and their classes follow
nov-14's `ui-menu`, which ran the same machine through Ark UI, and nov-14's
separate `ui-context-menu` is folded in as `MenuContextTrigger`.

```tsx
import { Button } from "@ryangreenup/zag-framework-adapter-button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ryangreenup/zag-framework-adapter-menu";

<Menu onSelect={(details) => console.log(details.value)}>
  <MenuTrigger
    render={(props) => (
      <Button {...props()} variant="outline">
        Actions
      </Button>
    )}
  />
  <MenuContent>
    <MenuItem value="save">Save document</MenuItem>
    <MenuSub>
      <MenuSubTrigger>Share</MenuSubTrigger>
      <MenuSubContent>
        <MenuItem value="link">Copy link</MenuItem>
      </MenuSubContent>
    </MenuSub>
    <MenuItem value="delete" variant="destructive">
      Delete document
    </MenuItem>
  </MenuContent>
</Menu>;
```

`Menu` takes the props of the Zag menu machine, among them `onSelect`, `open`
with `onOpenChange`, `closeOnSelect`, `positioning`, `dir` and `aria-label`. The
box opens below the trigger's end edge, or below and after the pointer when it
opens at a point; `positioning` overrides that. It is mounted when it first
opens and unmounted when it closes; set `lazyMount` or `unmountOnExit` to false
to change that.

`MenuTrigger` and `MenuContextTrigger` are buttons: pass `class`, or `render`
another element in their place and spread the props they are given. The
trigger's `aria-controls` names the box only while the box is in the DOM.

`MenuContent` includes its portal and positioner, and holds the items directly.
`MenuItem` takes `value`, `disabled`, `closeOnSelect`, `valueText` for
typeahead, `variant="destructive"` and its own `onSelect`. `MenuQuickItem` lays
an item out as a column. `MenuGroup` takes a `heading`, or use `MenuGroupLabel`
inside it. `MenuCheckboxItem` is controlled with `checked` and
`onCheckedChange`; `MenuRadioGroup` with `value` and `onValueChange`, around
`MenuRadioItem`s. `MenuShortcut` is a hint at the end of an item, and
`MenuArrow` points at the trigger.

## Submenus

Put a `MenuSub` inside a `MenuContent`, with a `MenuSubTrigger` and a
`MenuSubContent` inside it. The submenu registers with its parent, so pointer
intent, keyboard navigation (the forward arrow opens it, the back arrow and
Escape close it) and dismissal work across the tree. A submenu takes the
parent's `dir` unless given its own.

## Right-click menus

`MenuContextTrigger` is an area that opens the menu at the pointer on
right-click, or on a long press with touch. It is a button of type `button`, so
a left click does not submit a form around it.

```tsx
<Menu>
  <MenuContextTrigger class="h-48 w-80">Right-click here</MenuContextTrigger>
  <MenuContent>
    <MenuItem value="rename">Rename</MenuItem>
  </MenuContent>
</Menu>
```

## Opening at a point

When there is no element to hang a trigger on, as with the bars of a chart drawn
on a canvas, control `open` and pass `anchorPoint`, in viewport pixels. The menu
then needs no trigger at all. Give it an `aria-label`, since there is no trigger
to name it.

```tsx
import type { Point } from "@ryangreenup/zag-framework-adapter-menu";

const [open, setOpen] = createSignal(false);
const [point, setPoint] = createSignal<Point>();

// An ECharts flame graph: params.event.event is the browser's MouseEvent.
chart.on("click", (params) => {
  const event = params.event?.event;
  if (event instanceof MouseEvent) {
    setPoint({ x: event.clientX, y: event.clientY });
    setOpen(true);
  }
});

<Menu
  anchorPoint={point()}
  aria-label="Frame actions"
  onOpenChange={(details) => setOpen(details.open)}
  onSelect={(details) => runAction(details.value)}
  open={open()}
>
  <MenuContent>
    <MenuItem value="focus">Focus on frame</MenuItem>
    <MenuItem value="copy">Copy frame name</MenuItem>
  </MenuContent>
</Menu>;
```

Clicking elsewhere while the menu is open closes it on the press, through
`onOpenChange`, and the click then reopens it at the new point. A new
`anchorPoint` while open moves the box. When the menu closes, focus goes where
`finalFocusEl` says, since there is no trigger to return it to. The
`OpenAtPoint` story in Storybook does this on a plain clickable area.

Zag's own `anchorPoint` prop is not read by its machine in this version (only
its context trigger sets the point), so `Menu` places the box against the point
itself, through `positioning.getAnchorElement`.

## Changes from nov-14

- nov-14's `ui-context-menu` parts are this package's parts: `ContextMenu` is
  `Menu`, `ContextMenuTrigger` is `MenuContextTrigger`, and every other
  `ContextMenuX` is `MenuX`. Its `data-slot`s are the menu's.
- There is no `@rs/ui-locale`. `dir` goes to the machine, and submenus inherit
  it. nov-14 swapped in a fallback locale (`ar` or `en-US`) to change direction,
  since Ark read direction from the locale; that, and the tests of which locale
  reached the items, are gone.
- The items sit directly in `menu-content`; there is no `menu-list` element.
  nov-14 patched Zag so a list part inside the content worked.
- `useMenu()` returns the API store; read `useMenu().open`, not
  `useMenu()().open`.
- `anchorPoint` is new, and so is an item's own `onSelect` as a plain function.
- Parts take no `asChild`; the triggers take `render`.

## Layout

```text
src/
  index.ts          The whole public surface.
  menu.tsx          The machine, the context, `anchorPoint`, and submenu wiring.
  menu-triggers.tsx The trigger and the right-click area.
  menu-content.tsx  The box, the submenu parts, the arrow and the shortcut.
  menu-items.tsx    Items, checkbox and radio items, groups and the separator.
  menu-classes.ts   Class lists shared by several parts.
tests/
  menu.browser.test.tsx  Actions, checkbox and radio items, submenus in both directions, the arrow, right-click, opening at a point, in Chromium.
  structure.test.ts      No source file imports a Zag runtime.
```

## Limits

- The machine sets a box opened at a point about 4px before it on the inline
  axis; the tests allow for that.
- No menubar, and no menu with several triggers (`triggerValue`).
- No test loads the stylesheet, so nothing checks how the menu looks.

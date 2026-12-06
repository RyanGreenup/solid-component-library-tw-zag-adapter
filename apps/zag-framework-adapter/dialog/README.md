# zag-framework-adapter-dialog

A modal dialog for Solid 2. It is `@zag-js/dialog` run through `createZag`, with
`createPresence` keeping the box mounted while it animates out. Both come from
`@ryangreenup/zag-framework-adapter-lib`. The component holds no state of its
own.

```tsx
<Dialog
  trigger="Delete"
  title="Delete the file?"
  description="This cannot be undone."
  open={open()}
  onOpenChange={setOpen}
>
  <button onClick={remove}>Delete</button>
</Dialog>
```

Leave `open` out and the dialog owns its state; `defaultOpen` sets where it
starts.

## Layout

```text
src/
  index.ts     The whole public surface: Dialog and DialogProps.
  dialog.tsx   The component.
tests/
  dialog.test.tsx     Controlled and uncontrolled round trips, and unmounting.
  structure.test.ts   No source file imports a Zag runtime.
  support/harness.ts  settleFrames and the Solid diagnostics guard.
```

## Styling

The package ships no styles. Every part carries `data-scope="dialog"` and a
`data-part`: `trigger`, `backdrop`, `positioner`, `content`, `title`,
`description`, `close-trigger`. The `class` prop goes on the content box.

To animate the exit, put a CSS animation on the content's `[data-state=closed]`.
The box stays in the DOM until the animation ends. With no animation it leaves
one frame after closing.

## No build step

The package exports its TypeScript source. A Solid component has to be compiled
by the app that uses it, with that app's Solid compiler settings, so a workspace
app imports the source and its own Vite build compiles it. Add a build when the
package is published.

## Limits

- The tests run in jsdom. Focus trapping, outside clicks and scroll lock need a
  real browser and are not tested here.
- `tests/support/harness.ts` copies three helpers from the adapter library's
  tests. When a third component package needs them, give the library a
  `./testing` export and delete the copy.

import type { JSX } from "@solidjs/web";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRootProvider,
  DialogTrigger,
  useDialog,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

// Long enough for a dialog that was going to open or close to have done so.
// `support/harness.ts` has the same wait, but it imports from Node.
const nextFrame = async (): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- requestAnimationFrame has no promise form
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const settleFrames = async (): Promise<void> => {
  flush();
  await nextFrame();
  await nextFrame();
  flush();
};

const ProfileContent = (): JSX.Element => (
  <DialogContent>
    <DialogHeader
      description="Change your public profile."
      title="Edit profile"
    />
    <DialogBody scrollFade>Profile settings</DialogBody>
    <DialogFooter>
      <DialogClose aria-label="Done">Done</DialogClose>
    </DialogFooter>
  </DialogContent>
);

const overlaySelector = '[data-slot="dialog-overlay"]';

const pointerDownOutside = (): void => {
  const positioner = document.querySelector('[data-slot="dialog-positioner"]');
  if (positioner !== null) {
    fireEvent.pointerDown(positioner);
  }
};

describe("dialog", () => {
  afterEach(cleanup);

  it("opens labelled content and closes through an action", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <ProfileContent />
      </Dialog>
    ));
    const trigger = screen.getByRole("button", { name: "Edit" });

    expect(screen.queryByRole("dialog")).toBeNull();

    trigger.click();
    await vi.waitFor(() => {
      const content = screen.getByRole("dialog", { name: "Edit profile" });

      expect({
        controls: trigger.getAttribute("aria-controls"),
        description: content.getAttribute("aria-describedby"),
      }).toStrictEqual({
        controls: content.id,
        description: screen.getByText("Change your public profile.").id,
      });
    });
    screen.getByRole("button", { name: "Done" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    });
  });

  it("dismisses with Escape and restores trigger focus", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <ProfileContent />
      </Dialog>
    ));
    const trigger = screen.getByRole("button", { name: "Edit" });
    trigger.focus();
    trigger.click();
    await vi.waitFor(() => {
      expect(screen.getByRole("dialog")).toBeDefined();
    });
    fireEvent.keyDown(document, { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it("supports nonmodal content without a backdrop or close button", async () => {
    render(() => (
      <Dialog defaultOpen modal={false}>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent
          bottomStickOnMobile={false}
          showCloseButton={false}
          size="xl"
        >
          <DialogHeader>Preview</DialogHeader>
        </DialogContent>
      </Dialog>
    ));
    await vi.waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Preview" })).toBeDefined();
      expect(document.querySelector('[data-slot="dialog-overlay"]')).toBeNull();
      expect(screen.queryByRole("button", { name: /close/iu })).toBeNull();
    });
  });

  it("opens and closes with a hook-backed root provider", async () => {
    render(() => {
      const dialog = useDialog();
      return (
        <DialogRootProvider value={dialog}>
          <DialogTrigger>Edit</DialogTrigger>
          <ProfileContent />
        </DialogRootProvider>
      );
    });
    screen.getByRole("button", { name: "Edit" }).click();
    await vi.waitFor(() => {
      expect(screen.getByRole("dialog")).toBeDefined();
    });
    screen.getByRole("button", { name: "Done" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("omits the backdrop for a nonmodal hook-backed root provider", async () => {
    render(() => {
      const dialog = useDialog({ defaultOpen: true, modal: false });
      return (
        <DialogRootProvider value={dialog}>
          <DialogContent>
            <DialogHeader>Preview</DialogHeader>
          </DialogContent>
        </DialogRootProvider>
      );
    });
    const content = await screen.findByRole("dialog", { name: "Preview" });

    expect(content.getAttribute("aria-modal")).toBe("false");
    expect(document.querySelector(overlaySelector)).toBeNull();
  });

  it("renders the backdrop for a modal hook-backed root provider", async () => {
    render(() => {
      const dialog = useDialog({ defaultOpen: true });
      return (
        <DialogRootProvider value={dialog}>
          <ProfileContent />
        </DialogRootProvider>
      );
    });
    const content = await screen.findByRole("dialog");

    expect(content.getAttribute("aria-modal")).toBe("true");
    expect(document.querySelector(overlaySelector)).not.toBeNull();
  });

  it("dismisses when the pointer goes down outside the content", async () => {
    const onInteractOutside = vi.fn<(event: Event) => void>();
    render(() => (
      <Dialog defaultOpen onInteractOutside={onInteractOutside}>
        <ProfileContent />
      </Dialog>
    ));
    await screen.findByRole("dialog");
    // The outside-interaction listener attaches a frame after opening, so
    // repeat the press until it lands.
    await vi.waitFor(() => {
      pointerDownOutside();

      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(onInteractOutside).toHaveBeenCalledOnce();
  });

  it("stays open on outside interaction when closeOnInteractOutside is false", async () => {
    const onInteractOutside = vi.fn<(event: Event) => void>();
    render(() => (
      <Dialog
        closeOnInteractOutside={false}
        defaultOpen
        onInteractOutside={onInteractOutside}
      >
        <ProfileContent />
      </Dialog>
    ));
    await screen.findByRole("dialog");
    await vi.waitFor(() => {
      pointerDownOutside();

      expect(onInteractOutside).toHaveBeenCalledWith(expect.any(Event));
    });

    // Escape still closes it, which also proves the dialog outlived the
    // outside interaction.
    expect(screen.getByRole("dialog")).toBeDefined();

    fireEvent.keyDown(document, { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("moves focus to the requested element when it opens", async () => {
    render(() => (
      <Dialog initialFocusEl={() => screen.getByLabelText("Name")}>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent>
          <DialogHeader title="Rename" />
          <button type="button">First</button>
          <input aria-label="Name" />
        </DialogContent>
      </Dialog>
    ));
    screen.getByRole("button", { name: "Edit" }).click();
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText("Name"));
    });
  });

  it("passes the alertdialog role through to the content", async () => {
    render(() => (
      <Dialog defaultOpen role="alertdialog">
        <ProfileContent />
      </Dialog>
    ));
    const content = await screen.findByRole("alertdialog", {
      name: "Edit profile",
    });

    expect(content.dataset["slot"]).toBe("dialog-content");
  });

  it("stacks a nested dialog and closes only the top one with Escape", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader title="Parent" />
          <Dialog>
            <DialogTrigger>Confirm</DialogTrigger>
            <DialogContent showCloseButton={false}>
              <DialogHeader title="Child" />
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    ));
    screen.getByRole("button", { name: "Edit" }).click();
    const parent = await screen.findByRole("dialog", { name: "Parent" });

    expect(Object.hasOwn(parent.dataset, "hasNested")).toBe(false);

    screen.getByRole("button", { name: "Confirm" }).click();
    const child = await screen.findByRole("dialog", { name: "Child" });
    await vi.waitFor(() => {
      expect({
        childNested: Object.hasOwn(child.dataset, "nested"),
        parentCount: parent.style.getPropertyValue("--nested-layer-count"),
        parentHasNested: Object.hasOwn(parent.dataset, "hasNested"),
      }).toStrictEqual({
        childNested: true,
        parentCount: "1",
        parentHasNested: true,
      });
    });
    fireEvent.keyDown(document, { key: "Escape" });
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Child" })).toBeNull();
      expect(Object.hasOwn(parent.dataset, "hasNested")).toBe(false);
    });

    expect(screen.getByRole("dialog", { name: "Parent" })).toBe(parent);
  });

  it("follows a controlled open prop and reports requested changes", async () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(() => {
      const [open, setOpen] = createSignal(false);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              setOpen(true);
            }}
          >
            Open from outside
          </button>
          <Dialog
            open={open()}
            onOpenChange={(details) => {
              onOpenChange(details.open);
              setOpen(details.open);
            }}
          >
            <ProfileContent />
          </Dialog>
        </>
      );
    });

    expect(screen.queryByRole("dialog")).toBeNull();

    screen.getByRole("button", { name: "Open from outside" }).click();
    await screen.findByRole("dialog", { name: "Edit profile" });

    // Opening through the prop is not a request, so nothing is reported.
    expect(onOpenChange).not.toHaveBeenCalled();

    screen.getByRole("button", { name: "Done" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(onOpenChange.mock.calls).toStrictEqual([[false]]);
  });

  it("keeps a controlled dialog open when the parent ignores the request", async () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(() => (
      <Dialog
        open
        onOpenChange={(details) => {
          onOpenChange(details.open);
        }}
      >
        <ProfileContent />
      </Dialog>
    ));
    await screen.findByRole("dialog");
    screen.getByRole("button", { name: "Done" }).click();
    await vi.waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it("runs the caller's handler on the trigger and still opens", async () => {
    const onClick = vi.fn<() => void>();
    render(() => (
      <Dialog>
        <DialogTrigger onClick={onClick}>Edit</DialogTrigger>
        <ProfileContent />
      </Dialog>
    ));
    screen.getByRole("button", { name: "Edit" }).click();
    await screen.findByRole("dialog", { name: "Edit profile" });

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("hands the box to the caller's ref", async () => {
    const received: HTMLElement[] = [];
    render(() => (
      <Dialog defaultOpen>
        <DialogContent
          ref={(element) => {
            received.push(element);
          }}
        >
          <DialogHeader title="Rename" />
        </DialogContent>
      </Dialog>
    ));
    const content = await screen.findByRole("dialog", { name: "Rename" });

    expect(received).toStrictEqual([content]);
  });

  it("lets the caller's handler veto opening and closing", async () => {
    render(() => (
      <Dialog>
        <DialogTrigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Blocked
        </DialogTrigger>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader title="Unsaved" />
          <DialogClose
            onClick={(event) => {
              event.preventDefault();
            }}
          >
            Stay
          </DialogClose>
          <DialogClose>Leave</DialogClose>
        </DialogContent>
      </Dialog>
    ));
    screen.getByRole("button", { name: "Blocked" }).click();
    await settleFrames();

    expect(screen.queryByRole("dialog")).toBeNull();

    screen.getByRole("button", { name: "Edit" }).click();
    await screen.findByRole("dialog", { name: "Unsaved" });
    screen.getByRole("button", { name: "Stay" }).click();
    await settleFrames();

    expect(screen.queryByRole("dialog", { name: "Unsaved" })).not.toBeNull();

    screen.getByRole("button", { name: "Leave" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("takes the parts' ids from the root", async () => {
    render(() => (
      <Dialog ids={{ content: "profile-box", trigger: "profile-open" }}>
        <DialogTrigger>Edit</DialogTrigger>
        <ProfileContent />
      </Dialog>
    ));
    const trigger = screen.getByRole("button", { name: "Edit" });
    trigger.click();
    const content = await screen.findByRole("dialog", { name: "Edit profile" });

    expect({
      content: content.id,
      controls: trigger.getAttribute("aria-controls"),
      trigger: trigger.id,
    }).toStrictEqual({
      content: "profile-box",
      controls: "profile-box",
      trigger: "profile-open",
    });
  });

  it("renders the trigger and a close action through the render prop", async () => {
    const onClick = vi.fn<() => void>();
    render(() => (
      <Dialog>
        <DialogTrigger
          onClick={onClick}
          render={(trigger) => (
            <Button {...trigger()} variant="outline">
              Edit
            </Button>
          )}
        />
        <DialogContent showCloseButton={false}>
          <DialogHeader title="Rename" />
          <DialogClose render={(close) => <Button {...close()}>Done</Button>} />
        </DialogContent>
      </Dialog>
    ));
    const trigger = screen.getByRole("button", { name: "Edit" });

    expect({
      button: trigger.dataset["button"],
      slot: trigger.dataset["slot"],
      variant: trigger.dataset["variant"],
    }).toStrictEqual({
      button: "",
      slot: "dialog-trigger",
      variant: "outline",
    });

    trigger.click();
    const content = await screen.findByRole("dialog", { name: "Rename" });

    expect(onClick).toHaveBeenCalledOnce();
    expect(trigger.getAttribute("aria-controls")).toBe(content.id);

    screen.getByRole("button", { name: "Done" }).click();
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});

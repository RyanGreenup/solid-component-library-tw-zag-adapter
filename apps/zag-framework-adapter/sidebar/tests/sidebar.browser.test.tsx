import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Sidebar,
  SidebarMenuButton,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/** The state, as `state:openMobile:isMobile`. */
const ViewState = (): JSX.Element => {
  const sidebar = useSidebar();
  return (
    <output data-testid="state">{`${sidebar.state}:${sidebar.openMobile}:${sidebar.isMobile}`}</output>
  );
};

const setViewport = (width: number): MediaQueryList => {
  vi.stubGlobal("innerWidth", width);
  const query = globalThis.matchMedia("(max-width: 767px)");
  vi.spyOn(globalThis, "matchMedia").mockReturnValue(query);
  return query;
};

const requireElement = (
  container: HTMLElement,
  selector: string,
): HTMLElement => {
  const element = container.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`Missing ${selector}`);
  }
  return element;
};

const ControlledSidebar = (): JSX.Element => {
  const [open, setOpen] = createSignal(true);
  return (
    <SidebarProvider
      onOpenChange={(value) => {
        setOpen(value);
      }}
      open={open()}
      persist={false}
    >
      <SidebarTrigger />
      <ViewState />
    </SidebarProvider>
  );
};

const ReactiveMenu = (): JSX.Element => {
  const [active, setActive] = createSignal(false);
  return (
    <SidebarProvider persist={false}>
      <SidebarMenuButton
        isActive={active()}
        onClick={() => {
          setActive(true);
        }}
      >
        Inbox
      </SidebarMenuButton>
    </SidebarProvider>
  );
};

describe("sidebar", () => {
  afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    await globalThis.cookieStore.delete("sidebar_state");
  });

  it("toggles from its trigger and from Ctrl+B, and keeps the change in a cookie", () => {
    setViewport(1024);
    const onClick = vi.fn<() => void>();
    const view = render(() => (
      <SidebarProvider>
        <SidebarTrigger onClick={onClick} />
        <ViewState />
      </SidebarProvider>
    ));
    fireEvent.click(view.getByRole("button", { name: "Toggle Sidebar" }));
    flush();

    expect(view.getByTestId("state").textContent).toBe("collapsed:false:false");
    expect(onClick).toHaveBeenCalledOnce();
    expect(document.cookie).toContain("sidebar_state=false");

    const event = new KeyboardEvent("keydown", {
      cancelable: true,
      ctrlKey: true,
      key: "b",
    });
    globalThis.dispatchEvent(event);
    flush();

    expect(view.getByTestId("state").textContent).toBe("expanded:false:false");
    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves a handled shortcut and rich text editing alone", () => {
    setViewport(1024);
    const view = render(() => (
      <SidebarProvider persist={false}>
        <div contenteditable data-testid="editor" />
        <ViewState />
      </SidebarProvider>
    ));
    fireEvent.keyDown(view.getByTestId("editor"), { key: "b", metaKey: true });
    flush();
    const handled = new KeyboardEvent("keydown", {
      cancelable: true,
      ctrlKey: true,
      key: "b",
    });
    handled.preventDefault();
    globalThis.dispatchEvent(handled);
    flush();

    expect(view.getByTestId("state").textContent).toBe("expanded:false:false");
    expect(document.cookie).not.toContain("sidebar_state=");
  });

  it("does not listen for the shortcut when it is off", () => {
    setViewport(1024);
    const view = render(() => (
      <SidebarProvider persist={false} shortcut={false}>
        <ViewState />
      </SidebarProvider>
    ));
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", { ctrlKey: true, key: "b" }),
    );
    flush();

    expect(view.getByTestId("state").textContent).toBe("expanded:false:false");
  });

  it("follows a controlled open prop", () => {
    setViewport(1024);
    const view = render(ControlledSidebar);
    fireEvent.click(view.getByRole("button", { name: "Toggle Sidebar" }));
    flush();

    expect(view.getByTestId("state").textContent).toBe("collapsed:false:false");
  });

  it("becomes a sheet on a narrow viewport, apart from the desktop state", async () => {
    const query = setViewport(1024);
    const view = render(() => (
      <SidebarProvider persist={false}>
        <Sidebar>
          <p>Mobile navigation</p>
        </Sidebar>
        <SidebarTrigger />
        <ViewState />
      </SidebarProvider>
    ));
    vi.stubGlobal("innerWidth", 390);
    query.dispatchEvent(new Event("change"));
    flush();
    fireEvent.click(view.getByRole("button", { name: "Toggle Sidebar" }));
    flush();

    expect(view.getByTestId("state").textContent).toBe("expanded:true:true");

    const sheet = await within(document.body).findByRole("dialog", {
      name: "Sidebar",
    });

    expect(sheet.textContent).toContain("Mobile navigation");
    expect(sheet.dataset["side"]).toBe("left");

    vi.stubGlobal("innerWidth", 1024);
    query.dispatchEvent(new Event("change"));
    flush();

    expect(view.getByTestId("state").textContent).toBe("expanded:true:false");
  });

  it("clamps a rail drag and collapses when dragged past the minimum", () => {
    setViewport(1024);
    const view = render(() => (
      <SidebarProvider persist={false}>
        <Sidebar>
          <SidebarRail />
        </Sidebar>
        <ViewState />
      </SidebarProvider>
    ));
    const sidebar = requireElement(view.container, "[data-slot=sidebar]");
    Object.defineProperty(sidebar, "offsetWidth", { value: 256 });
    const rail = view.getByRole("button", {
      hidden: true,
      name: "Resize or toggle sidebar",
    });
    // Synthetic pointer events have no native pointer to capture.
    vi.spyOn(rail, "setPointerCapture").mockReturnValue();
    fireEvent.pointerDown(rail, { clientX: 256, pointerId: 1 });
    flush();
    fireEvent.pointerMove(rail, { clientX: 500, pointerId: 1 });
    flush();
    const wrapper = requireElement(
      view.container,
      "[data-slot=sidebar-wrapper]",
    );

    expect(wrapper.style.getPropertyValue("--sidebar-width")).toBe("360px");
    expect(wrapper.dataset["resizing"]).toBe("");

    fireEvent.pointerMove(rail, { clientX: 50, pointerId: 1 });
    flush();

    expect(view.getByTestId("state").textContent).toBe("collapsed:false:false");

    fireEvent.pointerUp(rail, { pointerId: 1 });
    flush();

    expect(wrapper.dataset["resizing"]).toBeUndefined();
  });

  it("marks the active menu button", () => {
    const view = render(ReactiveMenu);
    const button = view.getByRole("button", { name: "Inbox" });

    expect(button.dataset["active"]).toBe("false");

    fireEvent.click(button);
    flush();

    expect(button.dataset["active"]).toBe("true");
  });

  it("renders a menu button as a link, with a tooltip only while collapsed", async () => {
    setViewport(1024);
    const view = render(() => (
      <SidebarProvider defaultOpen={false} persist={false}>
        <SidebarMenuButton
          id="nav-home"
          render={(part) => (
            // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a button's shared props, on a link
            <a {...(part() as object)} href="#home">
              <span>Home</span>
            </a>
          )}
          tooltip="Home page"
        />
        <SidebarTrigger />
      </SidebarProvider>
    ));
    const link = view.getByRole("link", { name: "Home" });

    expect({
      id: link.id,
      slot: link.dataset["slot"],
      typed: link.hasAttribute("type"),
    }).toStrictEqual({
      id: "nav-home",
      slot: "sidebar-menu-button",
      typed: false,
    });

    fireEvent.pointerMove(link, { pointerType: "mouse" });
    const tip = await within(document.body).findByRole("tooltip");

    expect(tip.textContent).toBe("Home page");
  });
});
